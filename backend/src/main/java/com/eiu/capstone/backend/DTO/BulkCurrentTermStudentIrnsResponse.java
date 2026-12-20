package com.eiu.capstone.backend.DTO;

import java.util.List;
import java.util.Map;

/**
 * Current-quarter enrolled student IRNs for Bulk Grading drop gates,
 * plus enrollment {@code fullName} keyed by IRN for display.
 * Includes inactive/suspended accounts; {@code student_code} only.
 */
public class BulkCurrentTermStudentIrnsResponse {

    private final List<String> irns;
    private final Map<String, String> namesByIrn;

    public BulkCurrentTermStudentIrnsResponse(List<String> irns) {
        this(irns, Map.of());
    }

    public BulkCurrentTermStudentIrnsResponse(List<String> irns, Map<String, String> namesByIrn) {
        this.irns = irns != null ? List.copyOf(irns) : List.of();
        this.namesByIrn = namesByIrn != null ? Map.copyOf(namesByIrn) : Map.of();
    }

    public List<String> getIrns() {
        return irns;
    }

    public Map<String, String> getNamesByIrn() {
        return namesByIrn;
    }
}
