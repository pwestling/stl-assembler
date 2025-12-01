# Architectural Decision Records

## ADR-001: Service Module Organization

### Context
Need to extract business logic from App.tsx into separate modules. Must decide on organization structure.

### Options Considered
1. Single large service file with all business logic
   - Pros: Simple, one import in App.tsx
   - Cons: Could become unwieldy, mixing different concerns

2. Domain-based service modules (jointCalculations, transformUtilities, fileLoading)
   - Pros: Clear separation of concerns, easier to test individually
   - Cons: More files to manage

3. Feature-based modules (assembly, import, export)
   - Pros: Aligns with user features
   - Cons: Would require more restructuring, crosses current boundaries

### Decision
Choose option 2: Domain-based service modules. This provides the clearest separation of concerns and makes testing easier.

### Consequences
- Each service module will be focused on one domain area
- Tests can be written for each module independently
- Future developers can easily find and modify specific functionality

## ADR-002: Testing Strategy

### Context
Need to decide on testing approach for the extracted business logic.

### Options Considered
1. Use existing Bun harness pattern
   - Pros: Consistent with existing tests in codebase
   - Cons: Not integrated into build pipeline

2. Introduce new test framework (Jest/Vitest)
   - Pros: Better tooling, coverage reports
   - Cons: Adds complexity, diverges from existing pattern

### Decision
Use existing Bun harness pattern to maintain consistency with the codebase.

### Consequences
- Tests are simple scripts that can be run with `bun`
- Manual test execution required
- Future migration to proper test framework remains possible

## ADR-003: Import Naming Conventions

### Context
The file loading service function conflicts with React event handler naming.

### Options Considered
1. Keep original names
   - Pros: No changes needed
   - Cons: Naming collision

2. Alias imports
   - Pros: Clear distinction, no conflicts
   - Cons: Slightly more verbose

### Decision
Alias the service function as `processFileInput` to avoid confusion with the React handler `handleFileInputChange`.

### Consequences
- Clear distinction between service functions and React handlers
- No naming conflicts
- Pattern can be applied to other services if needed