// Each pair describes the radius and height of a turned wooden piece.
export function turnedProfile(shape, w, h, m) {
  switch (shape) {
    case 'pawn': {
      const neck = h * 0.62;
      const r = w * 0.41;
      const center = h - r;
      const points = [[0, 0], [w * .51, 0], [w * .56, .06*m], [w * .56, .13*m],
        [w * .52, .19*m], [w * .44, h*.14], [w * .35, h*.24], [w * .26, h*.40],
        [w * .23, h*.52], [w * .25, neck-.08*m], [w * .31, neck-.04*m],
        [w * .31, neck], [w * .24, neck+.04*m]];
      for (let i = 0; i <= 20; i++) {
        const angle = .76 + (Math.PI - .76) * i / 20;
        points.push([r*Math.sin(angle), center-r*Math.cos(angle)]);
      }
      return points;
    }
    case 'pebble':
      return [[0,0],[.42,0],[.53,.022],[.63,.068],[.70,.145],[.73,.24],[.725,.34],
        [.69,.44],[.61,.54],[.49,.62],[.35,.67],[.18,.699],[0,.71]].map(([r,y])=>[r*w,y*w]);
    case 'sphere': {
      const radius = w * .62;
      const foot = .36*m;
      const points = [[0,0],[.74*radius,0],[.81*radius,foot*.12],[.82*radius,foot*.28],
        [.77*radius,foot*.5],[.57*radius,foot*.82],[.52*radius,foot]];
      for (let i=0; i<=24; i++) {
        const angle = .53 + (Math.PI-.53)*i/24;
        points.push([radius*Math.sin(angle),foot+radius*(.92-Math.cos(angle))]);
      }
      return points;
    }
    case 'cylinder':
      return [[0,0],[w*.51,0],[w*.55,.018*m],[w*.57,.06*m],[w*.555,h*.61],
        [w*.55,h*.63],[w*.504,h*.645],[w*.498,h*.655],[w*.53,h*.67],
        [w*.53,h-.09*m],[w*.52,h-.04*m],[w*.485,h-.009*m],[w*.44,h],[0,h]];
    case 'token':
      return [[0,0],[w*.62,0],[w*.665,.022],[w*.68,.055],[w*.68,.295],
        [w*.665,.33],[w*.63,.36],[w*.59,.36],[w*.56,.344],[w*.53,.36],[0,.36]];
    default: return null;
  }
}
