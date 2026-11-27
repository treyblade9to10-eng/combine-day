// Static data: positions, drills, NFL norms, schools, teams, name pools.
const POS = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K'];
const POS_NAME = { QB: 'Quarterback', RB: 'Running Back', WR: 'Wide Receiver', TE: 'Tight End', OL: 'Offensive Line', DL: 'Defensive Line', LB: 'Linebacker', CB: 'Cornerback', S: 'Safety', K: 'Kicker' };

// Age factors. Time drills: projected = raw * SPEED_AGE[age]. Jumps / strength: projected = raw / factor.
// Rough growth curves for boys (fun projections, not science). 21+ = 1.
const SPEED_AGE = { 10: .76, 11: .78, 12: .80, 13: .83, 14: .86, 15: .89, 16: .92, 17: .95, 18: .97, 19: .98, 20: .99 };
const VERT_AGE = { 10: .48, 11: .52, 12: .57, 13: .62, 14: .68, 15: .75, 16: .82, 17: .88, 18: .93, 19: .96, 20: .98 };
const BROAD_AGE = { 10: .58, 11: .62, 12: .66, 13: .71, 14: .76, 15: .82, 16: .87, 17: .92, 18: .95, 19: .97, 20: .99 };
const STR_AGE = { 10: .55, 11: .6, 12: .65, 13: .72, 14: .8, 15: .86, 16: .9, 17: .94, 18: .97, 19: 1, 20: 1 };
const ageF = (t, a) => (a >= 21 ? 1 : t[Math.max(10, a)]);

// NFL combine averages by position (projected numbers get compared to these). [mean, sd]
const NORMS = {
  forty:   { QB: 4.80, RB: 4.52, WR: 4.48, TE: 4.68, OL: 5.25, DL: 4.88, LB: 4.65, CB: 4.45, S: 4.52, K: 4.95, sd: .2 },
  vert:    { QB: 31, RB: 35, WR: 36, TE: 33, OL: 28, DL: 31, LB: 34, CB: 37, S: 36, K: 29, sd: 3.5 },
  broad:   { QB: 111, RB: 120, WR: 122, TE: 117, OL: 103, DL: 112, LB: 118, CB: 124, S: 122, K: 108, sd: 6 },
  bench:   { QB: 16, RB: 19, WR: 14, TE: 19, OL: 26, DL: 26, LB: 21, CB: 14, S: 16, K: 12, sd: 4.5 },
  shuttle: { QB: 4.35, RB: 4.30, WR: 4.25, TE: 4.40, OL: 4.75, DL: 4.55, LB: 4.30, CB: 4.20, S: 4.22, K: 4.50, sd: .18 },
  cone:    { QB: 7.10, RB: 7.05, WR: 6.95, TE: 7.15, OL: 7.75, DL: 7.40, LB: 7.05, CB: 6.95, S: 6.95, K: 7.30, sd: .3 },
};
// push-ups -> "bench reps" style number; bigger guys get more credit per push-up
const BENCH_POS = { QB: 1, RB: 1.1, WR: 1, TE: 1.15, OL: 1.35, DL: 1.35, LB: 1.15, CB: 1, S: 1, K: 1 };

// position drill per position
const POS_DRILL = {
  QB: { id: 'toss', name: 'Target Toss', unit: 'hits / 10', mean: 4, sd: 2,
    steps: ['Set a trash can, bucket, or tire 15 big steps away (about 15 yards).', 'Take 10 throws from a 3-step drop.', 'Count a hit if the ball lands in it or smacks it on the fly.'] },
  RB: { id: 'hands', name: 'Gauntlet Hands', unit: 'catches / 10', mean: 7, sd: 1.5,
    steps: ['Jog across in front of a friend about 8 yards away.', 'They throw 10 passes while you are moving.', 'Count clean catches (no bobbles to the ground).'] },
  LB: { id: 'skills', name: 'Ball Skills', unit: 'catches / 10', mean: 5, sd: 2,
    steps: ['Backpedal 5 yards, then break forward or sideways when your friend points.', 'They throw the ball high or to the side as you break.', '10 tries. Count catches.'] },
  OL: { id: 'plank', name: 'Anchor Plank', unit: 'seconds', mean: 90, sd: 40, time: true, up: true,
    steps: ['Get in a forearm plank: elbows under shoulders, body straight.', 'Start the stopwatch and hold as long as you can.', 'Stop when your knees or hips drop.'] },
  K: { id: 'kicks', name: 'Field Goal Kicks', unit: 'makes / 10', mean: 6, sd: 2,
    steps: ['Find a goalpost or pick two trees/poles about 6 big steps apart as uprights.', 'Kick from 20 yards (15 if you are under 14).', '10 kicks. Count the ones that go between.'] },
};
POS_DRILL.WR = POS_DRILL.TE = POS_DRILL.RB;
POS_DRILL.CB = POS_DRILL.S = POS_DRILL.LB;
POS_DRILL.DL = POS_DRILL.OL;

const DRILLS = [
  { id: 'forty', name: '40-Yard Dash', short: '40 YD', unit: 'seconds', kind: 'time', tool: 'stopwatch',
    steps: ['Measure 40 yards: a football field, or about 40 big steps.', 'Get in a 3-point stance at the start line.', 'A friend starts the stopwatch when your hand comes up and stops it when your chest crosses the line.', 'Best of 2 tries.'] },
  { id: 'vert', name: 'Vertical Jump', short: 'VERT', unit: 'inches', kind: 'dist',
    steps: ['Stand next to a wall and reach up as high as you can. Mark it (tape or chalk).', 'Now jump straight up from both feet and touch the wall as high as you can. Mark that.', 'Measure the gap between the two marks in inches.', 'Best of 3.'] },
  { id: 'broad', name: 'Broad Jump', short: 'BROAD', unit: 'feet + inches', kind: 'broad',
    steps: ['Toes behind a line. Swing your arms and jump forward with both feet.', 'You have to stick the landing (no falling back).', 'Measure from the line to the back of your heels.', 'Best of 2.'] },
  { id: 'bench', name: 'Push-Up Max', short: 'BENCH', unit: 'reps in 60 sec', kind: 'reps', tool: 'timer',
    steps: ['Stand-in for the 225 bench press.', 'Chest goes all the way down (fist height off the floor), arms lock out on top.', 'As many as you can in 60 seconds. Use the timer below.'] },
  { id: 'shuttle', name: '20-Yard Shuttle', short: 'SHUTTLE', unit: 'seconds', kind: 'time', tool: 'stopwatch',
    steps: ['Line up 3 cones (or shoes) 5 yards apart: left, middle, right.', 'Start at the middle. Sprint 5 to the right and touch the line with your hand.', 'Sprint 10 to the far left line and touch it.', 'Sprint 5 back through the middle. That is one rep.'] },
  { id: 'cone', name: '3-Cone Drill', short: '3-CONE', unit: 'seconds', kind: 'time', tool: 'stopwatch',
    steps: ['Set 3 cones in an L: start cone, one 5 yards ahead, one 5 yards to the side of that.', 'Sprint to cone 2 and back to start (touch the line).', 'Sprint back to cone 2, go around the outside of cone 3, weave back around cone 2 and finish at start.'] },
  { id: 'pos', name: 'Position Drill', short: 'POS', kind: 'pos' },
];

// overall weights per position: forty, vert, broad, bench, shuttle, cone, pos
const WEIGHTS = {
  QB: [.15, .05, .05, .05, .1, .1, .5], RB: [.3, .1, .1, .1, .15, .1, .15], WR: [.3, .12, .1, .05, .13, .1, .2],
  TE: [.2, .1, .1, .15, .1, .1, .25], OL: [.1, .05, .1, .3, .15, .1, .2], DL: [.25, .1, .1, .25, .1, .1, .1],
  LB: [.25, .1, .1, .15, .15, .1, .15], CB: [.3, .12, .12, .04, .12, .1, .2], S: [.28, .12, .12, .08, .12, .1, .18],
  K: [.1, .05, .05, 0, .05, .05, .7],
};

// schools: name, tier (3 = blue blood, 2 = power conf, 1 = group of 5 / FCS, 0 = small school)
const SCHOOLS = [
  ['Alabama', 3], ['Ohio State', 3], ['Georgia', 3], ['Texas', 3], ['LSU', 3], ['Michigan', 3], ['USC', 3], ['Oregon', 3], ['Notre Dame', 3], ['Clemson', 3], ['Oklahoma', 3], ['Penn State', 3], ['Florida', 3], ['Miami', 3], ['Florida State', 3],
  ['Tennessee', 2], ['Texas A&M', 2], ['Auburn', 2], ['Ole Miss', 2], ['South Carolina', 2], ['Kentucky', 2], ['Missouri', 2], ['Arkansas', 2], ['Mississippi State', 2], ['Vanderbilt', 2],
  ['Wisconsin', 2], ['Iowa', 2], ['Minnesota', 2], ['Nebraska', 2], ['Michigan State', 2], ['Indiana', 2], ['Illinois', 2], ['Northwestern', 2], ['Purdue', 2], ['Maryland', 2], ['Rutgers', 2], ['UCLA', 2], ['Washington', 2],
  ['Colorado', 2], ['Utah', 2], ['BYU', 2], ['Arizona', 2], ['Arizona State', 2], ['Kansas State', 2], ['Kansas', 2], ['Iowa State', 2], ['Oklahoma State', 2], ['Texas Tech', 2], ['TCU', 2], ['Baylor', 2], ['Houston', 2], ['Cincinnati', 2], ['West Virginia', 2], ['UCF', 2],
  ['North Carolina', 2], ['NC State', 2], ['Duke', 2], ['Virginia Tech', 2], ['Virginia', 2], ['Louisville', 2], ['Pitt', 2], ['Syracuse', 2], ['Boston College', 2], ['Wake Forest', 2], ['Georgia Tech', 2], ['SMU', 2], ['Stanford', 2], ['California', 2],
  ['Boise State', 1], ['Memphis', 1], ['Tulane', 1], ['Navy', 1], ['Army', 1], ['Air Force', 1], ['San Diego State', 1], ['Fresno State', 1], ['Toledo', 1], ['Liberty', 1], ['App State', 1], ['James Madison', 1], ['Marshall', 1], ['Northern Illinois', 1],
  ['North Dakota State', 1], ['South Dakota State', 1], ['Montana', 1], ['Jackson State', 1],
  ['Wisconsin-Whitewater', 0], ['UW-Oshkosh', 0], ['Carroll University', 0], ['Small School / D2', 0],
];
const SCHOOL_TIER = Object.fromEntries(SCHOOLS);
const TIER_NAME = ['Small School', 'Group of 5 / FCS', 'Power Conference', 'Blue Blood'];
const TIER_BUMP = [-2, -.5, .5, 1.5]; // draft stock bump (scouting exposure), not OVR

// NFL teams: abbr, city, name, color, color2
const TEAMS = [
  ['ARI', 'Arizona', 'Cardinals', '#97233F', '#FFB612'], ['ATL', 'Atlanta', 'Falcons', '#A71930', '#111111'], ['BAL', 'Baltimore', 'Ravens', '#241773', '#9E7C0C'], ['BUF', 'Buffalo', 'Bills', '#00338D', '#C60C30'],
  ['CAR', 'Carolina', 'Panthers', '#0085CA', '#101820'], ['CHI', 'Chicago', 'Bears', '#0B162A', '#C83803'], ['CIN', 'Cincinnati', 'Bengals', '#FB4F14', '#111111'], ['CLE', 'Cleveland', 'Browns', '#311D00', '#FF3C00'],
  ['DAL', 'Dallas', 'Cowboys', '#003594', '#869397'], ['DEN', 'Denver', 'Broncos', '#FB4F14', '#002244'], ['DET', 'Detroit', 'Lions', '#0076B6', '#B0B7BC'], ['GB', 'Green Bay', 'Packers', '#203731', '#FFB612'],
  ['HOU', 'Houston', 'Texans', '#03202F', '#A71930'], ['IND', 'Indianapolis', 'Colts', '#002C5F', '#A2AAAD'], ['JAX', 'Jacksonville', 'Jaguars', '#006778', '#D7A22A'], ['KC', 'Kansas City', 'Chiefs', '#E31837', '#FFB81C'],
  ['LV', 'Las Vegas', 'Raiders', '#000000', '#A5ACAF'], ['LAC', 'Los Angeles', 'Chargers', '#0080C6', '#FFC20E'], ['LAR', 'Los Angeles', 'Rams', '#003594', '#FFA300'], ['MIA', 'Miami', 'Dolphins', '#008E97', '#FC4C02'],
  ['MIN', 'Minnesota', 'Vikings', '#4F2683', '#FFC62F'], ['NE', 'New England', 'Patriots', '#002244', '#C60C30'], ['NO', 'New Orleans', 'Saints', '#101820', '#D3BC8D'], ['NYG', 'New York', 'Giants', '#0B2265', '#A71930'],
  ['NYJ', 'New York', 'Jets', '#125740', '#FFFFFF'], ['PHI', 'Philadelphia', 'Eagles', '#004C54', '#A5ACAF'], ['PIT', 'Pittsburgh', 'Steelers', '#101820', '#FFB612'], ['SF', 'San Francisco', '49ers', '#AA0000', '#B3995D'],
  ['SEA', 'Seattle', 'Seahawks', '#002244', '#69BE28'], ['TB', 'Tampa Bay', 'Buccaneers', '#D50A0A', '#34302B'], ['TEN', 'Tennessee', 'Titans', '#0C2340', '#4B92DB'], ['WAS', 'Washington', 'Commanders', '#5A1414', '#FFB612'],
].map(([abbr, city, name, c1, c2]) => ({ abbr, city, name, c1, c2 }));

// draft value by position (teams love QBs and pass rushers, nobody spends a 1st on a kicker)
const POS_VALUE = { QB: 4, DL: 2, CB: 1.5, OL: 1.5, WR: 1, LB: 0, S: -.5, TE: -.5, RB: -1, K: -9 };
// how many of each position a draft class has (for generated prospects)
const POS_MIX = { QB: 14, RB: 22, WR: 36, TE: 16, OL: 44, DL: 42, LB: 28, CB: 32, S: 22, K: 6 };

const FIRST = 'Jalen Marcus Tyler Devin Jordan Caleb Isaiah Malik Bryce Cole Trent Darius Xavier Elijah Mason Jaylen Logan Hunter Cameron Andre Trey Dante Micah Zion Kobe Gavin Brady Jace Keon Tavion Owen Landon Rashad Nolan Quinn Reggie Corey Damon Luke Carter Miles Tre Chase Jalin Kyren Bo Ty Deshawn Carson Grant Javon Amari Kendall Roman Wyatt Cody Jamal Terrell Maxwell Brock Drew Silas Jonah Ezra Rocco Ahmad Kai Luca Beau Kingston Dax Ace Jett Rhett Easton Colby Knox Tanner Ryder Mekhi Cyrus Omari'.split(' ');
const LAST = 'Walker Brooks Hayes Carter Mitchell Coleman Bennett Foster Graham Simmons Reed Ward Price Jenkins Barnes Fisher Henderson Powell Russell Sanders Wallace Webb Crawford Dixon Grant Hunt Lane Myers Palmer Stone Warren Holt Kemp Pruitt Vance Rhodes Ellison Burke Calloway Dunn Fleming Gentry Harlan Ingram Jefferson Knight Lowe Mercer Nash Odom Pierce Quarles Rowe Sutton Tatum Upton Vaughn Whitfield York Abbott Benton Cross Drake Easley Ford Garrett Hollis Irving Jolly Keller Lyons Maddox Nix Overton Pope Ramsey Shaw Tolbert Vick Wade Boone Cash Hightower Ivory Joiner Lattimore McCray Okafor Sledge Tillman'.split(' ');
