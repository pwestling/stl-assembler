# Extract Business Logic from App.tsx

## Title
Extract joint calculation and transform business logic from App.tsx into dedicated service modules

## Problem Statement
The main App.tsx component (624 lines) contains significant business logic that violates separation of concerns:
- The `applyJointToParts` function (109 lines) handles complex joint transform calculations
- The `handleChangePartTransform` function (112 lines) implements ball connector pivot logic
- This domain logic is mixed with UI concerns, making it difficult to test, maintain, and reuse
- The architecture spec calls for a pluggable geometry engine, but current implementation tightly couples calculations to React components

## Constraints & Assumptions
- Must maintain exact current behavior - this is pure refactoring with no functional changes
- All existing tests must continue to pass
- The refactored code should be easier to test with pure functions
- Follow existing code patterns and TypeScript conventions in the codebase
- Keep changes focused on extracting business logic only (no UI changes)

## Proposed Approach
1. Create new service modules under a `services/` directory:
   - `jointCalculations.ts` - Pure functions for joint transform calculations
   - `transformUtilities.ts` - Utilities for transform operations including pivot rotations

2. Extract the `applyJointToParts` logic:
   - Move the entire function to `jointCalculations.ts`
   - Keep the same interface but make it a pure function
   - Import and use from App.tsx

3. Extract the ball connector pivot logic from `handleChangePartTransform`:
   - Create utilities for pivot-based rotation calculations
   - Separate the business logic from React state updates
   - Keep state management in App.tsx, move calculations to services

4. Add comprehensive unit tests for the extracted functions:
   - Test joint calculations with various connector configurations
   - Test pivot rotation math with edge cases
   - Ensure numerical stability and correctness

5. Update App.tsx to use the new services:
   - Import the extracted functions
   - Simplify event handlers to focus on state coordination
   - Maintain the same external behavior

## Risks / Open Questions
- **Risk**: Extracting logic might reveal hidden dependencies on React state
  - Mitigation: Carefully analyze all function dependencies before extraction
  
- **Risk**: Performance implications if functions are called more frequently
  - Mitigation: Profile before/after to ensure no regression

- **Question**: Should we also extract the file loading logic in this effort?
  - Decision: Yes, extract STL file loading logic as well since it's pure business logic

- **Question**: What level of test coverage should we aim for?
  - Decision: Comprehensive unit tests using Bun for all extracted functions, focusing on edge cases

## Success Criteria
- App.tsx reduced by ~300+ lines with business logic moved to services
- All existing functionality works exactly as before
- New unit tests provide >90% coverage of extracted functions using Bun test harnesses
- Code is more maintainable and follows single responsibility principle

Status: Approved by user on 2025-11-30