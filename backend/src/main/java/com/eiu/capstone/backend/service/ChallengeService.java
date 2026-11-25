package com.eiu.capstone.backend.service;

import com.eiu.capstone.backend.DTO.ChallengeBreakdownDTO;
import com.eiu.capstone.backend.DTO.ChallengeDTO;
import com.eiu.capstone.backend.model.Challenge;
import com.eiu.capstone.backend.model.ClassEntity;
import com.eiu.capstone.backend.model.ClassRelation;
import com.eiu.capstone.backend.model.Constructor;
import com.eiu.capstone.backend.model.Field;
import com.eiu.capstone.backend.model.Method;
import com.eiu.capstone.backend.model.SubmissionChallengeResult;
import com.eiu.capstone.backend.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.eiu.capstone.backend.utility.TimingLog;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class ChallengeService {

    private final ChallengeRepository challengeRepository;
    private final ClassEntityRepository classEntityRepository;
    private final FieldRepository fieldRepository;
    private final MethodRepository methodRepository;
    private final ConstructorRepository constructorRepository;
    private final ClassRelationRepository classRelationRepository;
    private final SubmissionChallengeResultRepository submissionChallengeResultRepository;
    private final SubmissionResolutionService submissionResolutionService;
    private final SubmissionResultLoader submissionResultLoader;
    private final boolean timingLog;

    public ChallengeService(ChallengeRepository challengeRepository,
                             ClassEntityRepository classEntityRepository,
                             FieldRepository fieldRepository,
                             MethodRepository methodRepository,
                             ConstructorRepository constructorRepository,
                             ClassRelationRepository classRelationRepository,
                             SubmissionChallengeResultRepository submissionChallengeResultRepository,
                             SubmissionResolutionService submissionResolutionService,
                             SubmissionResultLoader submissionResultLoader,
                             @Value("${app.grading.timing-log:false}") boolean timingLog) {
        this.challengeRepository = challengeRepository;
        this.classEntityRepository = classEntityRepository;
        this.fieldRepository = fieldRepository;
        this.methodRepository = methodRepository;
        this.constructorRepository = constructorRepository;
        this.classRelationRepository = classRelationRepository;
        this.submissionChallengeResultRepository = submissionChallengeResultRepository;
        this.submissionResolutionService = submissionResolutionService;
        this.submissionResultLoader = submissionResultLoader;
        this.timingLog = timingLog;
    }

    public List<ChallengeDTO> getChallengesForLab(UUID labId, UUID studentId) {
        long start = System.currentTimeMillis();
        List<Challenge> challenges = challengeRepository.findByLab_IdOrderByChallengeNumberAsc(labId);
        if (challenges.isEmpty()) {
            return List.of();
        }

        UUID referenceSubmissionId = submissionResolutionService.resolveLatestSubmissionId(labId, studentId);
        Map<UUID, Integer> storedScores = new HashMap<>();
        if (referenceSubmissionId != null) {
            for (SubmissionChallengeResult stored
                    : submissionChallengeResultRepository.findBySubmission_IdWithChallenge(referenceSubmissionId)) {
                storedScores.put(stored.getChallenge().getId(), toRoundedPercent(stored.getScore()));
            }
        }

        SubmissionCorrectIds correctIds = new SubmissionCorrectIds(Set.of(), Set.of(), Set.of(), Set.of());
        Map<UUID, List<Field>> fieldsByClass = Map.of();
        Map<UUID, List<Method>> methodsByClass = Map.of();
        Map<UUID, List<Constructor>> constructorsByClass = Map.of();
        Map<UUID, List<ClassEntity>> classesByChallenge = Map.of();
        if (referenceSubmissionId != null && storedScores.isEmpty()) {
            correctIds = submissionResultLoader.loadCorrectIds(referenceSubmissionId);
            List<ClassEntity> allClasses = classEntityRepository.findByChallengeInWithAttributes(challenges);
            List<Field> allFields = allClasses.isEmpty()
                    ? List.of()
                    : fieldRepository.findByClassEntityInWithDeclaration(allClasses);
            List<Method> allMethods = allClasses.isEmpty()
                    ? List.of()
                    : methodRepository.findByClassEntityInWithDeclaration(allClasses);
            List<Constructor> allConstructors = allClasses.isEmpty()
                    ? List.of()
                    : constructorRepository.findByClassEntityInWithDeclaration(allClasses);
            fieldsByClass = allFields.stream()
                    .collect(Collectors.groupingBy(f -> f.getClassEntity().getId()));
            methodsByClass = allMethods.stream()
                    .collect(Collectors.groupingBy(m -> m.getClassEntity().getId()));
            constructorsByClass = allConstructors.stream()
                    .collect(Collectors.groupingBy(c -> c.getClassEntity().getId()));
            classesByChallenge = allClasses.stream()
                    .collect(Collectors.groupingBy(c -> c.getChallenge().getId()));
        }

        List<ChallengeDTO> result = new ArrayList<>();
        for (Challenge challenge : challenges) {
            Integer score;
            if (!storedScores.isEmpty()) {
                score = storedScores.get(challenge.getId());
            } else if (referenceSubmissionId == null) {
                score = null;
            } else {
                score = computeChallengeScore(
                        classesByChallenge.getOrDefault(challenge.getId(), List.of()),
                        fieldsByClass,
                        methodsByClass,
                        constructorsByClass,
                        correctIds);
            }
            result.add(toSidebarDto(challenge, score));
        }

        TimingLog.line(timingLog, "Read challenges", System.currentTimeMillis() - start);
        return result;
    }

    public Map<UUID, List<ChallengeDTO>> listSidebarChallengesByLabIds(Collection<UUID> labIds) {
        if (labIds == null || labIds.isEmpty()) {
            return Map.of();
        }
        Map<UUID, List<ChallengeDTO>> byLab = new LinkedHashMap<>();
        for (UUID labId : labIds) {
            byLab.put(labId, new ArrayList<>());
        }
        for (Challenge challenge : challengeRepository.findByLab_IdInOrderByChallengeNumberAsc(labIds)) {
            UUID labId = challenge.getLab().getId();
            byLab.computeIfAbsent(labId, ignored -> new ArrayList<>()).add(toSidebarDto(challenge, null));
        }
        return byLab;
    }

    private ChallengeDTO toSidebarDto(Challenge challenge, Integer score) {
        return new ChallengeDTO(
                challenge.getId(),
                challenge.getChallengeNumber(),
                challenge.getName(),
                score,
                Math.max(1, challenge.getWeight()),
                Math.max(1, challenge.getClassWeight()),
                Math.max(1, challenge.getMmdWeight()),
                Math.max(1, challenge.getTestcaseWeight()),
                challenge.isHasMmd(),
                challenge.isHasClass(),
                challenge.isHasTestcase());
    }

    /**
     * Per-challenge scores for one submission: stored challenge rows when present,
     * otherwise recomputed from persisted element results (including relations).
     */
    public List<ChallengeBreakdownDTO> getChallengeBreakdownForSubmission(UUID submissionId, UUID labId) {
        List<SubmissionChallengeResult> stored =
                submissionChallengeResultRepository.findBySubmission_IdWithChallenge(submissionId);
        if (!stored.isEmpty()) {
            stored.sort(Comparator.comparing(r -> r.getChallenge().getChallengeNumber()));
            return stored.stream()
                    .map(r -> new ChallengeBreakdownDTO(
                            r.getChallenge().getName(),
                            r.isCorrect(),
                            toRoundedPercent(r.getScore())))
                    .toList();
        }

        List<Challenge> challenges = challengeRepository.findByLab_IdOrderByChallengeNumberAsc(labId);
        if (challenges.isEmpty()) {
            return List.of();
        }

        SubmissionCorrectIds correctIds = submissionResultLoader.loadCorrectIds(submissionId);
        List<ClassEntity> allClasses = classEntityRepository.findByChallengeInWithAttributes(challenges);
        List<ClassRelation> allRelations = allClasses.isEmpty()
                ? List.of()
                : classRelationRepository.findByClassEntityInWithEndpoints(allClasses);
        List<Field> allFields = allClasses.isEmpty()
                ? List.of()
                : fieldRepository.findByClassEntityInWithDeclaration(allClasses);
        List<Method> allMethods = allClasses.isEmpty()
                ? List.of()
                : methodRepository.findByClassEntityInWithDeclaration(allClasses);
        List<Constructor> allConstructors = allClasses.isEmpty()
                ? List.of()
                : constructorRepository.findByClassEntityInWithDeclaration(allClasses);

        Map<UUID, List<Field>> fieldsByClass = allFields.stream()
                .collect(Collectors.groupingBy(f -> f.getClassEntity().getId()));
        Map<UUID, List<Method>> methodsByClass = allMethods.stream()
                .collect(Collectors.groupingBy(m -> m.getClassEntity().getId()));
        Map<UUID, List<Constructor>> constructorsByClass = allConstructors.stream()
                .collect(Collectors.groupingBy(c -> c.getClassEntity().getId()));
        Map<UUID, List<ClassEntity>> classesByChallenge = allClasses.stream()
                .collect(Collectors.groupingBy(c -> c.getChallenge().getId()));
        Map<UUID, List<ClassRelation>> relationsByChallenge = allRelations.stream()
                .collect(Collectors.groupingBy(r -> r.getClassEntity().getChallenge().getId()));

        List<ChallengeBreakdownDTO> breakdown = new ArrayList<>();
        for (Challenge challenge : challenges) {
            Integer score = computeChallengeScore(
                    classesByChallenge.getOrDefault(challenge.getId(), List.of()),
                    fieldsByClass,
                    methodsByClass,
                    constructorsByClass,
                    relationsByChallenge.getOrDefault(challenge.getId(), List.of()),
                    correctIds);
            if (score == null) {
                continue;
            }
            breakdown.add(new ChallengeBreakdownDTO(challenge.getName(), score >= 100, score));
        }
        return breakdown;
    }

    /** Java-side challenge score from stored element results; null when the challenge has no gradable rubric elements. */
    public Integer computeChallengeScoreForSubmission(UUID submissionId, UUID challengeId) {
        Challenge challenge = challengeRepository.findById(challengeId).orElse(null);
        if (challenge == null) {
            return null;
        }
        List<ClassEntity> classes = classEntityRepository.findByChallengeInWithAttributes(List.of(challenge));
        if (classes.isEmpty()) {
            return null;
        }
        List<ClassRelation> relations = classRelationRepository.findByClassEntityInWithEndpoints(classes);
        SubmissionCorrectIds correctIds = submissionResultLoader.loadCorrectIds(submissionId);
        List<Field> fields = fieldRepository.findByClassEntityInWithDeclaration(classes);
        List<Method> methods = methodRepository.findByClassEntityInWithDeclaration(classes);
        List<Constructor> constructors = constructorRepository.findByClassEntityInWithDeclaration(classes);
        Map<UUID, List<Field>> fieldsByClass = fields.stream()
                .collect(Collectors.groupingBy(f -> f.getClassEntity().getId()));
        Map<UUID, List<Method>> methodsByClass = methods.stream()
                .collect(Collectors.groupingBy(m -> m.getClassEntity().getId()));
        Map<UUID, List<Constructor>> constructorsByClass = constructors.stream()
                .collect(Collectors.groupingBy(c -> c.getClassEntity().getId()));
        return computeChallengeScore(classes, fieldsByClass, methodsByClass, constructorsByClass, relations, correctIds);
    }

    private Integer computeChallengeScore(
                                          List<ClassEntity> classes,
                                          Map<UUID, List<Field>> fieldsByClass,
                                          Map<UUID, List<Method>> methodsByClass,
                                          Map<UUID, List<Constructor>> constructorsByClass,
                                          SubmissionCorrectIds correctIds) {
        return computeChallengeScore(classes, fieldsByClass, methodsByClass, constructorsByClass, List.of(), correctIds);
    }

    private Integer computeChallengeScore(
                                          List<ClassEntity> classes,
                                          Map<UUID, List<Field>> fieldsByClass,
                                          Map<UUID, List<Method>> methodsByClass,
                                          Map<UUID, List<Constructor>> constructorsByClass,
                                          List<ClassRelation> relations,
                                          SubmissionCorrectIds correctIds) {
        if (classes.isEmpty()) {
            return null;
        }

        List<Field> fields = new ArrayList<>();
        List<Method> methods = new ArrayList<>();
        List<Constructor> constructors = new ArrayList<>();
        for (ClassEntity classEntity : classes) {
            fields.addAll(fieldsByClass.getOrDefault(classEntity.getId(), List.of()));
            methods.addAll(methodsByClass.getOrDefault(classEntity.getId(), List.of()));
            constructors.addAll(constructorsByClass.getOrDefault(classEntity.getId(), List.of()));
        }

        int total = fields.size() + methods.size() + constructors.size() + relations.size();
        if (total == 0) {
            return null;
        }

        long correct = fields.stream().filter(f -> correctIds.fieldIds().contains(f.getId())).count()
                + methods.stream().filter(m -> correctIds.methodIds().contains(m.getId())).count()
                + constructors.stream().filter(c -> correctIds.constructorIds().contains(c.getId())).count()
                + relations.stream().filter(r -> correctIds.relationIds().contains(r.getId())).count();

        return (int) (correct * 100 / total);
    }

    private Integer toRoundedPercent(java.math.BigDecimal score) {
        return score == null ? null : score.setScale(0, java.math.RoundingMode.DOWN).intValue();
    }
}
