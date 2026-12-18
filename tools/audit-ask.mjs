#!/usr/bin/env node
// The asking entry of the audit's script (DEFECT_AUDIT.md 12.1). It is audit-tools.mjs under another name, and the
// name is the point: the permission rules allow audit-tools.mjs and nothing else of the audit's, so Claude Code asks
// the user before each call of this file and shows them the whole command. audit-tools.mjs runs the two things that
// reach past its sandbox only when it was started through this file: a project's own commands on this computer
// (test-clone --host), and an install command it does not know, which would run with the network.
// Its prompt is answered once each time. "Don't ask again" would let every such command run unasked from then on.
import './audit-tools.mjs';
