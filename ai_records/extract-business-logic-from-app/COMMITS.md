# Commit Plan for Business Logic Extraction

## Planned Commits

### 1. Create services directory structure and joint calculations module
- [x] Create `apps/web/src/services/` directory
- [x] Create `jointCalculations.ts` with extracted `applyJointToParts` logic
- [x] Add necessary imports and type definitions
- [x] No behavior changes yet

### 2. Create transform utilities module  
- [x] Create `transformUtilities.ts` with pivot rotation logic
- [x] Extract ball connector pivot calculations from `handleChangePartTransform`
- [x] Add helper functions for transform composition
- [x] No behavior changes yet

### 3. Create file loading service
- [x] Create `fileLoadingService.ts` with STL import logic
- [x] Extract file parsing and part creation from `handleFileInputChange`
- [x] Add proper error handling
- [x] No behavior changes yet

### 4. Add unit tests for joint calculations
- [x] Create `harness/test-joint-calculations.ts`
- [x] Implement comprehensive test cases for joint transforms
- [x] Test edge cases and error conditions
- [x] Ensure all tests pass

### 5. Add unit tests for transform utilities
- [x] Create `harness/test-transform-utilities.ts`
- [x] Test pivot rotation math with various scenarios
- [x] Test numerical stability and precision
- [x] Ensure all tests pass

### 6. Add unit tests for file loading service
- [x] Create `harness/test-file-loading.ts`
- [x] Test file parsing logic with mock data
- [x] Test error handling
- [x] Ensure all tests pass

### 7. Wire services into App.tsx and remove duplicated logic
- [x] Import all service modules in App.tsx
- [x] Replace inline implementations with service calls
- [x] Remove the original inline functions
- [x] Verify app still works exactly as before

### 8. Update ADR with final decisions and clean up
- [x] Document any architectural decisions made during implementation
- [x] Clean up any unused imports or code
- [x] Run final verification that everything works