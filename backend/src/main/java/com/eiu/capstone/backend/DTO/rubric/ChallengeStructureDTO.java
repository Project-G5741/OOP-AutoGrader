package com.eiu.capstone.backend.DTO.rubric;

import java.util.List;
import java.util.UUID;

import com.eiu.capstone.backend.utility.DefaultTrueBooleanDeserializer;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;

public record ChallengeStructureDTO(
        UUID id,
        String name,
        Integer challengeNumber,
        List<ClassStructureDTO> classes,
        List<RelationStructureDTO> relations,
        boolean hasMmd,
        boolean hasClass,
        @JsonDeserialize(using = DefaultTrueBooleanDeserializer.class)
        boolean hasTestcase,
        int weight,
        int classWeight,
        int mmdWeight,
        int testcaseWeight) {

    public ChallengeStructureDTO(UUID id,
                                 String name,
                                 Integer challengeNumber,
                                 List<ClassStructureDTO> classes,
                                 List<RelationStructureDTO> relations) {
        this(id, name, challengeNumber, classes, relations, true, true, true, 1, 1, 1, 1);
    }

    public ChallengeStructureDTO(UUID id,
                                 String name,
                                 Integer challengeNumber,
                                 List<ClassStructureDTO> classes,
                                 List<RelationStructureDTO> relations,
                                 boolean hasMmd) {
        this(id, name, challengeNumber, classes, relations, hasMmd, true, true, 1, 1, 1, 1);
    }

    public ChallengeStructureDTO(UUID id,
                                 String name,
                                 Integer challengeNumber,
                                 List<ClassStructureDTO> classes,
                                 List<RelationStructureDTO> relations,
                                 boolean hasMmd,
                                 boolean hasClass) {
        this(id, name, challengeNumber, classes, relations, hasMmd, hasClass, true, 1, 1, 1, 1);
    }

    /** Legacy full ctor (pre-{@code hasTestcase}); OT defaults on. */
    public ChallengeStructureDTO(UUID id,
                                 String name,
                                 Integer challengeNumber,
                                 List<ClassStructureDTO> classes,
                                 List<RelationStructureDTO> relations,
                                 boolean hasMmd,
                                 boolean hasClass,
                                 int weight,
                                 int classWeight,
                                 int mmdWeight,
                                 int testcaseWeight) {
        this(id, name, challengeNumber, classes, relations, hasMmd, hasClass, true,
                weight, classWeight, mmdWeight, testcaseWeight);
    }

    /** Legacy full ctor (pre-{@code hasClass}); Declaration and OT default on. */
    public ChallengeStructureDTO(UUID id,
                                 String name,
                                 Integer challengeNumber,
                                 List<ClassStructureDTO> classes,
                                 List<RelationStructureDTO> relations,
                                 boolean hasMmd,
                                 int weight,
                                 int classWeight,
                                 int mmdWeight,
                                 int testcaseWeight) {
        this(id, name, challengeNumber, classes, relations, hasMmd, true, true,
                weight, classWeight, mmdWeight, testcaseWeight);
    }
}
