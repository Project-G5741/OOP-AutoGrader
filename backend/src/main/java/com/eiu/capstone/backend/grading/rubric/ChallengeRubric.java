package com.eiu.capstone.backend.grading.rubric;

import java.util.List;
import java.util.UUID;

import com.eiu.capstone.backend.utility.DefaultTrueBooleanDeserializer;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ChallengeRubric(
        UUID challengeId,
        int challengeNumber,
        String name,
        List<ClassRubric> classes,
        List<RelationRubric> relations,
        List<TestcaseRubric> testcases,
        boolean hasMmd,
        boolean hasClass,
        @JsonDeserialize(using = DefaultTrueBooleanDeserializer.class)
        boolean hasTestcase,
        int weight,
        int classWeight,
        int mmdWeight,
        int testcaseWeight) {

    public ChallengeRubric(UUID challengeId,
                           int challengeNumber,
                           String name,
                           List<ClassRubric> classes,
                           List<RelationRubric> relations) {
        this(challengeId, challengeNumber, name, classes, relations, List.of(), true, true, true, 1, 1, 1, 1);
    }

    public ChallengeRubric(UUID challengeId,
                           int challengeNumber,
                           String name,
                           List<ClassRubric> classes,
                           List<RelationRubric> relations,
                           List<TestcaseRubric> testcases) {
        this(challengeId, challengeNumber, name, classes, relations, testcases, true, true, true, 1, 1, 1, 1);
    }

    public ChallengeRubric(UUID challengeId,
                           int challengeNumber,
                           String name,
                           List<ClassRubric> classes,
                           List<RelationRubric> relations,
                           List<TestcaseRubric> testcases,
                           boolean hasMmd) {
        this(challengeId, challengeNumber, name, classes, relations, testcases, hasMmd, true, true, 1, 1, 1, 1);
    }

    public ChallengeRubric(UUID challengeId,
                           int challengeNumber,
                           String name,
                           List<ClassRubric> classes,
                           List<RelationRubric> relations,
                           List<TestcaseRubric> testcases,
                           boolean hasMmd,
                           boolean hasClass) {
        this(challengeId, challengeNumber, name, classes, relations, testcases, hasMmd, hasClass, true, 1, 1, 1, 1);
    }

    /** Legacy full ctor (pre-{@code hasTestcase}); OT defaults on. */
    public ChallengeRubric(UUID challengeId,
                           int challengeNumber,
                           String name,
                           List<ClassRubric> classes,
                           List<RelationRubric> relations,
                           List<TestcaseRubric> testcases,
                           boolean hasMmd,
                           boolean hasClass,
                           int weight,
                           int classWeight,
                           int mmdWeight,
                           int testcaseWeight) {
        this(challengeId, challengeNumber, name, classes, relations, testcases, hasMmd, hasClass, true,
                weight, classWeight, mmdWeight, testcaseWeight);
    }

    /** Legacy full ctor (pre-{@code hasClass}); Declaration and OT default on. */
    public ChallengeRubric(UUID challengeId,
                           int challengeNumber,
                           String name,
                           List<ClassRubric> classes,
                           List<RelationRubric> relations,
                           List<TestcaseRubric> testcases,
                           boolean hasMmd,
                           int weight,
                           int classWeight,
                           int mmdWeight,
                           int testcaseWeight) {
        this(challengeId, challengeNumber, name, classes, relations, testcases, hasMmd, true, true,
                weight, classWeight, mmdWeight, testcaseWeight);
    }
}
