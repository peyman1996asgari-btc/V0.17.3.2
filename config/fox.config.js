/* FOXPIPO — fox video effects: ONE place to tune everything
   file: config/fox.config.js

   HOW TO ADD A VIDEO (no code change needed):
   1) Menu effect  -> drop a green-screen mp4 named  fox/menu/effect-3.mp4  (then effect-4.mp4 ...). Numbers must be consecutive.
   2) Cube clip    -> drop fox/cubes/<name>.mp4 using the file names listed under cubes.items below.
   3) Opening clip -> replace fox/splash/logo-mission.mp4 (black background) and its poster jpg.
   Videos are keyed (green removed) live in the browser, so the raw green-screen mp4 is enough.

   Per-video tuning (all optional):
     width    frame width as a fraction of the menu width (1 = full width)
     x        horizontal centre as a fraction of the menu width (menu effects only)
     ledge    where the "wall edge" is inside the video, 0 = top, 1 = bottom. That line is placed exactly on the top edge of the menu
     rate     playback speed
     key      {lo,hi} green-removal thresholds (raise hi if green fringes remain, lower if the fox turns transparent)
     timeline seconds from the start of the clip: spin = end of turbo spin, decay = end of slow-down,
              brake = menu fully stopped, hold = menu released and drifts again */
FP.config.fox={
  menuEffects:{
    dir:'fox/menu/',
    file:n=>'effect-'+n+'.mp4',
    maxProbe:12,
    order:'sequence',             // 'sequence' (1,2,3,...) or 'random'
    defaults:{width:1,x:.5,ledge:.86,rate:1,key:{lo:.06,hi:.20},timeline:{spin:4.0,decay:5.4,brake:5.9,hold:6.9}},
    overrides:{
      1:{width:1,ledge:.885,timeline:{spin:4.2,decay:5.6,brake:6.0,hold:6.9}}   // v0.17.2: second effect removed
    }
  },
  cubes:{
    dir:'fox/cubes/',
    defaults:{width:.80,ledge:.88,goAt:2.0,rate:1,key:{lo:.06,hi:.20}},   // goAt = seconds before the page opens
    reaction:{                    // v0.17.2: fox reaction clip inside the live-chart cube page, locked just above the back button
      file:'live-chart-reaction.mp4',   // drop this file in fox/cubes/ (green-screen mp4); nothing shows until it exists
      width:.55, ledge:.97, space:170, key:{lo:.06,hi:.20}, rate:1   // space = free height (px) reserved above the button while the clip exists
    },
    items:{                       // menu item id -> clip file name
      journal:{file:'journal.mp4',inPage:true,pageWidth:.5,space:150},   // v0.17.2: plays INSIDE the journal page (js/effects/page-fox.js), not on the menu cube
      edu:{file:'education.mp4',inPage:true,pageWidth:.5,space:150},       // v0.17.2: plays INSIDE the education page
      lchart:{file:'live-chart.mp4'},
      sess:{file:'sessions.mp4'},
      collab:{file:'collaboration.mp4'},
      strat:{file:'strategy.mp4'}
    }
  },
  splash:{
    file:'fox/splash/logo-mission.mp4',
    poster:'fox/splash/logo-mission-poster.jpg',
    first:'full',                 // first launch: 'full' | 'short' | 'skip'
    later:'short',                // later launches
    short:{from:3.2,to:6.2},      // seconds of the video used by the short version
    fadeMs:600,
    loadTimeoutMs:8000,           // v0.17.3: slow network — if the clip is not fully loaded after ~8 s the app does not wait (short clip if buffered, else straight in)
    slowFallback:'auto'           // 'auto' = short clip if already buffered, else skip | 'skip' = always straight in
  },
  turbo:{speed:5600,flickMin:1000,gain:2.1,maxV:9000,drift:26,dragStart:3}
};

FP.mod('config/fox.config.js');
