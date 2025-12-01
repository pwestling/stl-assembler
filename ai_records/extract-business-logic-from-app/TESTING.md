# Testing Strategy for Business Logic Extraction

## Testing Strategy

### Types of Tests

1. **Unit Tests for Joint Calculations**
   - Test `applyJointToParts` with various connector configurations:
     - Ball-socket joints with different offsets
     - Edge cases: zero offset, negative offset, large offset
     - Multiple joints on same parts
     - Invalid joint configurations
   - Test transform matrix calculations
   - Test axis alignment logic

2. **Unit Tests for Transform Utilities**
   - Test pivot rotation calculations:
     - Single ball connector pivot
     - Multiple ball connectors with selection
     - Parts without ball connectors
     - Edge cases: zero rotation, full rotation, negative angles
   - Test transform composition
   - Test numerical stability

3. **Unit Tests for File Loading Service**
   - Test STL file parsing logic extraction
   - Test part creation from loaded geometry
   - Test error handling for invalid files
   - Test multiple file handling

4. **Integration Tests**
   - Ensure App.tsx still works correctly with extracted services
   - Test that existing behavior is preserved
   - Verify no performance regression

### Tooling

- **Test Framework**: Bun test runner (following existing pattern)
- **Test Files**: 
  - `harness/test-joint-calculations.ts`
  - `harness/test-transform-utilities.ts`
  - `harness/test-file-loading.ts`
- **Test Data**: Synthetic test cases with known correct outputs

### Automation

- Tests will be run manually using `bun run` commands
- Follow existing harness pattern from sphere fitting and joint snapping tests
- Tests should be runnable independently

## If No Automated Tests Are Added

Not applicable - this effort specifically includes comprehensive unit tests as a core deliverable. The extracted business logic will be thoroughly tested to ensure correctness and prevent regressions.