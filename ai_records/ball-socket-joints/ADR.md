# ADR – Ball–Socket Joints & Snapping (v1)

## Decision 1 – Joint Model Shape

- **Context**
  - The project spec defines a generic `Joint` interface with connector ids,
    offset, and twist. For this effort we only need ball–socket joints.
- **Options Considered**
  - Use a generic `connectorAId` / `connectorBId` shape immediately.
  - Use a more specific `ballConnectorId` / `socketConnectorId` shape tailored
    to ball–socket joints.
- **Decision**
  - Introduce a `Joint` model with explicit `ballConnectorId` and
    `socketConnectorId` fields plus `offset` and `twistDeg`. This keeps the
    implementation clear and type-safe for the only supported joint type,
    while leaving room to generalize later if needed.
- **Consequences**
  - Implementation code can directly enforce ball/socket pairing without
    additional type checks.
  - A later effort that introduces peg/hole or more generic joints may either
    extend this model or introduce a discriminated union of joint types.

## Decision 2 – Applying Joint Transforms

- **Context**
  - Parts already have editable transforms (position + rotation). Joints must
  move parts based on connector geometry without introducing a second,
  conflicting transform system.
- **Options Considered**
  - Maintain separate “base” and “joint” transforms and combine them at
    render time.
  - Treat joints as operations that directly update the existing part
    transform when joint data changes.
- **Decision**
  - For this first version, treat joints as **snap operations** that compute
    and write a new position for the ball’s part whenever the joint or its
    offset changes, leaving rotation unchanged.
- **Consequences**
  - Implementation remains simple and easy to reason about.
  - Manual transform edits after snapping will not update joint parameters;
    joints are not a fully live constraint system yet.
  - A later effort can introduce a more sophisticated model if needed.

## Decision 3 – Twist Handling (Deferred)

- **Context**
  - The spec’s joint model includes `twistDeg` for rotation around the joint
    axis. Implementing twist correctly requires careful handling of part
    orientation and coordinate frames.
- **Options Considered**
  - Implement full twist-aware orientation changes in this effort.
  - Represent twist on the model but ignore it in the solver until we have
    more time to design and test it.
- **Decision**
  - Include `twistDeg` in the `Joint` model but **do not** use it to modify
    part rotation in this effort. Focus on getting center alignment and offset
    along the socket axis correct first.
- **Consequences**
  - The UI may initially expose only offset; twist-aware controls can be added
    in a follow-up effort.
  - Future work can evolve the solver without breaking the current snapping
    behavior.

