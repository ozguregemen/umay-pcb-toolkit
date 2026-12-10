// Aggregates all engine test cases. Used by the Node runner (engine.test.js)
// and the browser runner (tests/index.html).

import { cases as pcb } from './cases/pcb.js';
import { cases as si } from './cases/si.js';
import { cases as power } from './cases/power.js';
import { cases as circuit } from './cases/circuit.js';
import { cases as extra } from './cases/extra.js';
import { cases as matching } from './cases/matching.js';
import { cases as interfaces } from './cases/interfaces.js';
import { cases as stackup } from './cases/stackup.js';
import { cases as circuit2 } from './cases/circuit2.js';
import { cases as power2 } from './cases/power2.js';
import { cases as diagrams } from './cases/diagrams.js';
import { cases as integrity } from './cases/integrity.js';
import { cases as search } from './cases/search.js';
import { cases as math } from './cases/math.js';
import { cases as tolerance } from './cases/tolerance.js';
import { cases as powertree } from './cases/powertree.js';
import { cases as arith } from './cases/arith.js';
import { cases as thermalvia } from './cases/thermalvia.js';
import { cases as dcdrop } from './cases/dcdrop.js';
import { cases as termination } from './cases/termination.js';
import { cases as protection } from './cases/protection.js';
import { cases as stencil } from './cases/stencil.js';
import { cases as holdup } from './cases/holdup.js';
import { cases as linkbudget } from './cases/linkbudget.js';
import { cases as xtalgm } from './cases/xtalgm.js';
import { cases as nextsteps } from './cases/nextsteps.js';
import { cases as sweep } from './cases/sweep.js';
import { cases as fabnotes } from './cases/fabnotes.js';
import { cases as report } from './cases/report.js';
import { cases as panel } from './cases/panel.js';
import { cases as cable } from './cases/cable.js';
import { cases as kicadrules } from './cases/kicadrules.js';
import { cases as origin } from './cases/origin.js';
import { cases as landpattern } from './cases/landpattern.js';
import { cases as spacing } from './cases/spacing.js';
import { cases as embresistor } from './cases/embresistor.js';
import { cases as units } from './cases/units.js';
import { cases as mechanical } from './cases/mechanical.js';
import { cases as diffvia } from './cases/diffvia.js';
import { cases as emcrad } from './cases/emcrad.js';
import { cases as hysteresis } from './cases/hysteresis.js';
import { cases as uart } from './cases/uart.js';
import { cases as canbit } from './cases/canbit.js';

export const cases = [
  ...pcb, ...si, ...power, ...circuit, ...extra,
  ...matching, ...interfaces, ...stackup, ...circuit2, ...power2,
  ...diagrams, ...integrity, ...search, ...math, ...tolerance, ...powertree, ...arith, ...thermalvia, ...dcdrop,
  ...termination, ...protection, ...stencil, ...holdup, ...linkbudget, ...xtalgm, ...nextsteps, ...sweep, ...fabnotes, ...report, ...panel, ...cable, ...kicadrules, ...origin, ...landpattern, ...spacing, ...embresistor, ...units, ...mechanical, ...diffvia, ...emcrad, ...hysteresis, ...uart, ...canbit,
];
