package com.eiu.capstone.backend.utility;

import java.io.IOException;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;

/**
 * Missing or null JSON booleans become {@code true} (pillar flags default on).
 */
public final class DefaultTrueBooleanDeserializer extends JsonDeserializer<Boolean> {

    @Override
    public Boolean deserialize(JsonParser parser, DeserializationContext context) throws IOException {
        return parser.getValueAsBoolean(true);
    }

    @Override
    public Boolean getNullValue(DeserializationContext context) {
        return Boolean.TRUE;
    }

    @Override
    public Boolean getAbsentValue(DeserializationContext context) {
        return Boolean.TRUE;
    }
}
