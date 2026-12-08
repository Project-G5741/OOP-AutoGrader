package com.eiu.capstone.backend.grading;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.eiu.capstone.backend.DTO.ChallengeDetailBundleDTO;
import com.eiu.capstone.backend.DTO.ClassDetailDTO;
import com.eiu.capstone.backend.DTO.MmdClassDTO;
import com.eiu.capstone.backend.DTO.MmdResponseDTO;
import com.eiu.capstone.backend.DTO.TestcaseResultDTO;
import com.eiu.capstone.backend.grading.ParsedSubmissionSnapshot.ChallengeSnapshot;
import com.eiu.capstone.backend.grading.pipeline.MmdPillarGrader;
import com.eiu.capstone.backend.grading.rubric.ChallengeRubric;
import com.eiu.capstone.backend.grading.rubric.LabRubricSnapshot;
import com.eiu.capstone.backend.grading.testcase.TestcaseResultMapper;
import com.eiu.capstone.backend.model.SubmissionConstructorResult;
import com.eiu.capstone.backend.model.SubmissionFieldResult;
import com.eiu.capstone.backend.model.SubmissionMethodResult;
import com.eiu.capstone.backend.model.SubmissionRelationResult;
import com.eiu.capstone.backend.model.SubmissionTestcaseResult;
import com.eiu.capstone.backend.model.TestcaseResultStatus;
import com.eiu.capstone.backend.service.ChallengeCompileErrors;
import com.eiu.capstone.backend.service.ClassStructureService;
import com.eiu.capstone.backend.service.DisclosureMode;
import com.eiu.capstone.backend.service.SubmissionCorrectIds;
import com.eiu.capstone.backend.service.SubmissionMmdMetaStore.ChallengeMmdMeta;

@Component
public class LabResultAssembler {

    private final ClassStructureService classStructureService;
    private final TestcaseResultMapper testcaseResultMapper;

    public LabResultAssembler(ClassStructureService classStructureService,
                              TestcaseResultMapper testcaseResultMapper) {
        this.classStructureService = classStructureService;
        this.testcaseResultMapper = testcaseResultMapper;
    }

    public Map<String, ChallengeDetailBundleDTO> assemble(
            UUID submissionId,
            LabRubricSnapshot rubric,
            GradingService.GradingComputationResult computed,
            Map<UUID, ChallengeCompileErrors> compileErrorsByChallengeId,
            Map<UUID, String> normalizationNoticesByChallengeId) {
        return assemble(
                submissionId,
                rubric,
                computed,
                compileErrorsByChallengeId,
                normalizationNoticesByChallengeId,
                DisclosureMode.STUDENT);
    }

    public Map<String, ChallengeDetailBundleDTO> assemble(
            UUID submissionId,
            LabRubricSnapshot rubric,
            GradingService.GradingComputationResult computed,
            Map<UUID, ChallengeCompileErrors> compileErrorsByChallengeId,
            Map<UUID, String> normalizationNoticesByChallengeId,
            DisclosureMode disclosureMode) {
        DisclosureMode mode = disclosureMode != null ? disclosureMode : DisclosureMode.STUDENT;
        // Student upload: scores + applicability only (detail trees via GET). Lecturer bulk keeps full trees.
        return assemble(
                submissionId,
                rubric,
                computed,
                compileErrorsByChallengeId,
                normalizationNoticesByChallengeId,
                mode,
                mode == DisclosureMode.STUDENT);
    }

    public Map<String, ChallengeDetailBundleDTO> assemble(
            UUID submissionId,
            LabRubricSnapshot rubric,
            GradingService.GradingComputationResult computed,
            Map<UUID, ChallengeCompileErrors> compileErrorsByChallengeId,
            Map<UUID, String> normalizationNoticesByChallengeId,
            DisclosureMode disclosureMode,
            boolean thinTrees) {

        DisclosureMode mode = disclosureMode != null ? disclosureMode : DisclosureMode.STUDENT;

        List<ChallengeRubric> challengeRubrics = rubric.byChallengeNumber().values().stream()
                .sorted(Comparator.comparingInt(ChallengeRubric::challengeNumber))
                .toList();

        SubmissionCorrectIds correctIds = correctIdsFrom(computed);
        Map<UUID, ChallengeCompileErrors> compileErrors = compileErrorsByChallengeId != null
                ? compileErrorsByChallengeId
                : Map.of();
        Map<UUID, String> normalizationNotices = normalizationNoticesByChallengeId != null
                ? normalizationNoticesByChallengeId
                : Map.of();

        Map<UUID, SubmissionTestcaseResult> testcaseResultsById = computed.testcaseResults.stream()
                .collect(Collectors.toMap(
                        result -> result.getTestcase().getId(),
                        result -> result,
                        (left, right) -> left,
                        LinkedHashMap::new));

        Map<String, ChallengeDetailBundleDTO> labResult = new LinkedHashMap<>();
        for (ChallengeRubric challengeRubric : challengeRubrics) {
            int number = challengeRubric.challengeNumber();
            UUID challengeId = challengeRubric.challengeId();

            ChallengeSnapshot snapshot = computed.snapshotsByChallengeId != null
                    ? computed.snapshotsByChallengeId.get(challengeId)
                    : null;

            // Missing graded pillars (e.g. student omitted this challenge folder): keep scores at 0
            // but honor the rubric's has_class / has_mmd / has_testcase+OT presence so drawers still show those tabs.
            boolean defaultTestcaseApplicable = challengeRubric.hasTestcase()
                    && challengeRubric.testcases() != null
                    && !challengeRubric.testcases().isEmpty();
            PillarScoreBreakdown pillarScores = computed.pillarScoresByChallengeNumber.getOrDefault(
                    number,
                    new PillarScoreBreakdown(
                            BigDecimal.ZERO,
                            BigDecimal.ZERO,
                            BigDecimal.ZERO,
                            BigDecimal.ZERO,
                            challengeRubric.hasClass(),
                            challengeRubric.hasMmd(),
                            defaultTestcaseApplicable));

            ChallengeCompileErrors challengeCompileErrors =
                    compileErrors.getOrDefault(challengeId, ChallengeCompileErrors.none());
            // Thin student upload omits detail trees except compile-error Class cards (toast + Declaration).
            boolean omitDetailTrees = thinTrees && challengeCompileErrors.isEmpty();

            List<ClassDetailDTO> classData;
            MmdResponseDTO mmdResponse;
            List<TestcaseResultDTO> testcases;
            if (omitDetailTrees) {
                classData = List.of();
                mmdResponse = new MmdResponseDTO(List.of(), null);
                testcases = List.of();
            } else {
                classData = pillarScores.classApplicable()
                        ? classStructureService.buildClassDataFromRubric(
                                challengeRubric,
                                correctIds,
                                challengeCompileErrors,
                                snapshot,
                                mode)
                        : List.of();

                if (thinTrees) {
                    mmdResponse = new MmdResponseDTO(List.of(), null);
                    testcases = List.of();
                } else if (pillarScores.mmdApplicable()) {
                    MmdPillarGrader.MmdPillarResult mmdResult = computed.mmdResultsByChallengeNumber.get(number);
                    ChallengeMmdMeta mmdMeta = computed.mmdMetaByChallengeId.get(challengeId);
                    Boolean mmdSubmittedOverride = mmdResult != null
                            ? mmdResult.mmdSubmitted()
                            : (mmdMeta != null ? mmdMeta.mmdSubmitted : Boolean.FALSE);
                    List<MmdClassDTO> mmdClasses = classStructureService.buildMmdDataFromRubric(
                            challengeRubric,
                            correctIds,
                            mmdResult != null ? mmdResult.outcome() : null,
                            mmdSubmittedOverride,
                            mmdMeta,
                            submissionId,
                            snapshot,
                            mode);
                    String parseError = mmdMeta != null ? mmdMeta.parseError : null;
                    if (parseError == null && mmdResult != null) {
                        parseError = mmdResult.parseError();
                    }
                    mmdResponse = new MmdResponseDTO(mmdClasses, parseError);
                    testcases = pillarScores.testcaseApplicable()
                            ? buildTestcaseResults(challengeRubric, testcaseResultsById, mode)
                            : List.of();
                } else {
                    mmdResponse = new MmdResponseDTO(List.of(), null);
                    testcases = pillarScores.testcaseApplicable()
                            ? buildTestcaseResults(challengeRubric, testcaseResultsById, mode)
                            : List.of();
                }
            }

            Map<String, BigDecimal> scores = Map.of(
                    "class", pillarScores.classPillar(),
                    "mmd", pillarScores.mmdPillar(),
                    "testcase", pillarScores.testcasePillar(),
                    "total", pillarScores.total());

            Map<String, Boolean> scoreApplicability = Map.of(
                    "class", pillarScores.classApplicable(),
                    "mmd", pillarScores.mmdApplicable(),
                    "testcase", pillarScores.testcaseApplicable());

            labResult.put("challenge_" + number, new ChallengeDetailBundleDTO(
                    classData, mmdResponse, testcases, scores, scoreApplicability,
                    normalizationNotices.get(challengeId)));
        }

        return labResult;
    }

    static SubmissionCorrectIds correctIdsFrom(GradingService.GradingComputationResult computed) {
        Set<UUID> fields = new HashSet<>();
        for (SubmissionFieldResult result : computed.fieldResults) {
            if (result.isCorrect()) {
                fields.add(result.getField().getId());
            }
        }
        Set<UUID> methods = new HashSet<>();
        for (SubmissionMethodResult result : computed.methodResults) {
            if (result.isCorrect()) {
                methods.add(result.getMethod().getId());
            }
        }
        Set<UUID> constructors = new HashSet<>();
        for (SubmissionConstructorResult result : computed.constructorResults) {
            if (result.isCorrect()) {
                constructors.add(result.getConstructor().getId());
            }
        }
        Set<UUID> relations = new HashSet<>();
        for (SubmissionRelationResult result : computed.relationResults) {
            if (result.isCorrect()) {
                relations.add(result.getClassRelation().getId());
            }
        }
        return new SubmissionCorrectIds(fields, methods, constructors, relations);
    }

    private List<TestcaseResultDTO> buildTestcaseResults(
            ChallengeRubric challengeRubric,
            Map<UUID, SubmissionTestcaseResult> testcaseResultsById,
            DisclosureMode disclosureMode) {
        return testcaseResultMapper.mapChallengeTestcases(
                challengeRubric.testcases(),
                testcaseResultsById,
                disclosureMode);
    }

    public static String toFrontendResult(TestcaseResultStatus status) {
        return switch (status) {
            case PASSED -> "PASS";
            case FAILED -> "FAIL";
            case ERROR -> "ERROR";
            case SKIPPED -> "SKIPPED";
        };
    }
}
