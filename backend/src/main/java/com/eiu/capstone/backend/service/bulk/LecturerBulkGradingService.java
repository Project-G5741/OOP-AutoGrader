package com.eiu.capstone.backend.service.bulk;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.eiu.capstone.backend.DTO.BulkCurrentTermStudentIrnsResponse;
import com.eiu.capstone.backend.DTO.BulkGradeResponse;
import com.eiu.capstone.backend.grading.GradedChallengeSummary;
import com.eiu.capstone.backend.grading.GradingOutcome;
import com.eiu.capstone.backend.grading.GradingService;
import com.eiu.capstone.backend.grading.rubric.LabRubricCache;
import com.eiu.capstone.backend.grading.rubric.LabRubricSnapshot;
import com.eiu.capstone.backend.model.Challenge;
import com.eiu.capstone.backend.model.Lab;
import com.eiu.capstone.backend.model.LabSubmission;
import com.eiu.capstone.backend.model.UserAccount;
import com.eiu.capstone.backend.plagiarism.PlagiarismFingerprintExtractor;
import com.eiu.capstone.backend.plagiarism.PlagiarismSignals;
import com.eiu.capstone.backend.repository.ChallengeRepository;
import com.eiu.capstone.backend.repository.LabRepository;
import com.eiu.capstone.backend.repository.TermEnrollmentRepository;
import com.eiu.capstone.backend.repository.TermRepository;
import com.eiu.capstone.backend.repository.UserAccountRepository;
import com.eiu.capstone.backend.service.DisclosureMode;
import com.eiu.capstone.backend.service.SubmissionStorageService;
import com.eiu.capstone.backend.utility.TimeUtil;

/**
 * Ephemeral one-student grade for lecturer Bulk Grading.
 * Grades via {@link GradingService} and never calls {@code UploadPersistService},
 * progress UPSERT, plagiarism inspect, or lab-statistics invalidate.
 */
@Service
public class LecturerBulkGradingService {

    private static final Pattern TEN_DIGIT_IRN = Pattern.compile("^\\d{10}$");

    private final LabRepository labRepository;
    private final ChallengeRepository challengeRepository;
    private final LabRubricCache labRubricCache;
    private final SubmissionStorageService submissionStorageService;
    private final GradingService gradingService;
    private final TermRepository termRepository;
    private final TermEnrollmentRepository termEnrollmentRepository;
    private final UserAccountRepository userAccountRepository;

    public LecturerBulkGradingService(LabRepository labRepository,
                                      ChallengeRepository challengeRepository,
                                      LabRubricCache labRubricCache,
                                      SubmissionStorageService submissionStorageService,
                                      GradingService gradingService,
                                      TermRepository termRepository,
                                      TermEnrollmentRepository termEnrollmentRepository,
                                      UserAccountRepository userAccountRepository) {
        this.labRepository = labRepository;
        this.challengeRepository = challengeRepository;
        this.labRubricCache = labRubricCache;
        this.submissionStorageService = submissionStorageService;
        this.gradingService = gradingService;
        this.termRepository = termRepository;
        this.termEnrollmentRepository = termEnrollmentRepository;
        this.userAccountRepository = userAccountRepository;
    }

    /**
     * Current-quarter enrolled {@code student_code} values (including inactive)
     * and {@code UserAccount.fullName} keyed by IRN.
     * HTTP 409 when no current quarter is set.
     */
    public BulkCurrentTermStudentIrnsResponse listCurrentTermStudentIrns() {
        requireCurrentTerm();
        List<Object[]> rows = termEnrollmentRepository.findStudentCodeAndFullNameEnrolledInCurrentTerm();
        Map<String, String> namesByIrn = new LinkedHashMap<>();
        if (rows != null) {
            for (Object[] row : rows) {
                if (row == null || row.length == 0 || row[0] == null) {
                    continue;
                }
                String irn = row[0].toString().trim();
                if (irn.isEmpty()) {
                    continue;
                }
                String name = row.length > 1 && row[1] != null ? row[1].toString().trim() : "";
                namesByIrn.putIfAbsent(irn, name);
            }
        }
        return new BulkCurrentTermStudentIrnsResponse(List.copyOf(namesByIrn.keySet()), namesByIrn);
    }

    public BulkGradeResponse gradeOne(UUID labId, BulkGradeMode mode, List<MultipartFile> files) {
        if (labId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "labId is required");
        }
        if (mode == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "mode is required (LAB or EXAM)");
        }

        Lab lab = labRepository.findById(labId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lab not found"));

        List<Challenge> challenges =
                challengeRepository.findByLab_IdOrderByChallengeNumberAsc(labId);
        int challengeCount = challenges.size();
        if (mode == BulkGradeMode.EXAM && challengeCount != 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Exam mode requires a lab with exactly 1 challenge (this lab has " + challengeCount + ")");
        }
        if (mode == BulkGradeMode.LAB && challengeCount < 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Lab mode requires a lab with at least one challenge");
        }

        int examChallengeNumber = 1;
        if (mode == BulkGradeMode.EXAM) {
            Integer number = challenges.get(0).getChallengeNumber();
            if (number == null || number < 1) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Exam lab challenge number is missing or invalid");
            }
            examChallengeNumber = number;
        }

        List<MultipartFile> remapped = BulkFolderPathRemapper.remap(files, mode, examChallengeNumber);
        String studentFolder = BulkFolderPathRemapper.extractStudentFolder(remapped);
        String irn = BulkFolderPathRemapper.extractIrn(studentFolder);
        requireValidBulkIrn(irn);
        String requestId = UUID.randomUUID().toString();

        Path submissionFolderToDelete = null;
        try {
            LabRubricSnapshot rubric = labRubricCache.get(lab);
            SubmissionStorageService.ProcessResult uploadResult =
                    submissionStorageService.processUpload(studentFolder, requestId, remapped, rubric);
            submissionFolderToDelete = uploadResult.submissionFolder;

            LabSubmission submission = new LabSubmission();
            submission.setId(UUID.randomUUID());
            submission.setUser(new UserAccount());
            submission.setLab(lab);
            submission.setAttemptNumber(1);
            submission.setScore(BigDecimal.ZERO);
            submission.setSubmittedAt(TimeUtil.nowInVietnam());

            GradingOutcome gradingOutcome = gradingService.gradeSubmission(
                    submission,
                    rubric,
                    uploadResult.challenges,
                    uploadResult.mmdByChallenge,
                    DisclosureMode.LECTURER);

            Map<UUID, Integer> challengeResult = new LinkedHashMap<>();
            for (GradedChallengeSummary graded : gradingOutcome.gradedChallenges()) {
                challengeResult.put(graded.challengeId(), graded.scorePercent());
            }

            PlagiarismSignals signals = PlagiarismFingerprintExtractor.extract(remapped);
            List<String> fileHashes = signals.fileHashes() != null ? signals.fileHashes() : List.of();

            return new BulkGradeResponse(
                    irn,
                    studentFolder,
                    gradingOutcome.overallScore(),
                    challengeResult,
                    gradingOutcome.labResult(),
                    fileHashes);
        } finally {
            if (submissionFolderToDelete != null) {
                submissionStorageService.deleteFolder(submissionFolderToDelete);
            }
        }
    }

    void requireValidBulkIrn(String irn) {
        requireCurrentTerm();
        if (irn == null || !TEN_DIGIT_IRN.matcher(irn).matches()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "IRN must be exactly 10 digits");
        }
        UserAccount user = userAccountRepository.findByStudentCode(irn)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "IRN is not enrolled in the current quarter"));
        if (!termEnrollmentRepository.existsByUser_IdAndTerm_CurrentTrue(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "IRN is not enrolled in the current quarter");
        }
    }

    private void requireCurrentTerm() {
        if (termRepository.findCurrent().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No current quarter is set");
        }
    }
}
