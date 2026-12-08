package unit.com.eiu.capstone.backend.utility;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.eiu.capstone.backend.DTO.rubric.ChallengeStructureDTO;
import com.eiu.capstone.backend.grading.rubric.ChallengeRubric;
import com.fasterxml.jackson.databind.ObjectMapper;

class DefaultTrueBooleanDeserializerTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void challengeRubric_missingHasTestcase_defaultsTrue() throws Exception {
        String json = """
                {
                  "challengeId": "%s",
                  "challengeNumber": 1,
                  "name": "P1",
                  "classes": [],
                  "relations": [],
                  "testcases": [],
                  "hasMmd": true,
                  "hasClass": true,
                  "weight": 1,
                  "classWeight": 1,
                  "mmdWeight": 1,
                  "testcaseWeight": 1
                }
                """.formatted(UUID.randomUUID());
        ChallengeRubric rubric = mapper.readValue(json, ChallengeRubric.class);
        assertTrue(rubric.hasTestcase());
    }

    @Test
    void challengeRubric_explicitFalse_staysFalse() throws Exception {
        String json = """
                {
                  "challengeId": "%s",
                  "challengeNumber": 1,
                  "name": "P1",
                  "classes": [],
                  "relations": [],
                  "testcases": [],
                  "hasMmd": true,
                  "hasClass": true,
                  "hasTestcase": false,
                  "weight": 1,
                  "classWeight": 1,
                  "mmdWeight": 1,
                  "testcaseWeight": 1
                }
                """.formatted(UUID.randomUUID());
        ChallengeRubric rubric = mapper.readValue(json, ChallengeRubric.class);
        assertFalse(rubric.hasTestcase());
    }

    @Test
    void challengeStructureDto_missingHasTestcase_defaultsTrue() throws Exception {
        String json = """
                {
                  "id": "%s",
                  "name": "P1",
                  "challengeNumber": 1,
                  "classes": [],
                  "relations": [],
                  "hasMmd": true,
                  "hasClass": true,
                  "weight": 1,
                  "classWeight": 1,
                  "mmdWeight": 1,
                  "testcaseWeight": 1
                }
                """.formatted(UUID.randomUUID());
        ChallengeStructureDTO dto = mapper.readValue(json, ChallengeStructureDTO.class);
        assertTrue(dto.hasTestcase());
    }
}
