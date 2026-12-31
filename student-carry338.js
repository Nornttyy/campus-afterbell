// Base spicy-strip grip on the 317 student hand. Canisters have their own
// thumb opposition. Item-specific finger wraps are in hand-sockets439.js
// and leave the base wrist pose and authored animation unchanged.
const profile={
  Index: [-0.37822, 0.02002, 0.39415, 0.08429],
  Middle: [-0.15787, 0.18335, 0.30516, -0.0849],
  Pinky: [-0.194, 0.25561, 0.22306, -0.34752],
  Thumb: [0.68065, -0.07694, -0.0493, 0.44252, 0.58395],
};

// Palm-local metres and XYZ Euler radians. Depth is the thickness of
// the held wrapper or phone. It never changes the hand or drawer copy.
function mount(viewScale,position,rotation,depth=1,thumb){
  return {viewScale,position,rotation,depth,profile:thumb?{...profile,Thumb:thumb}:profile};
}
export const studentCarryFits={
  snack: mount(.91343121, [.05801935, .13457198, -.08362127], [2.66097973, .27477686, -2.17570665], 1.36),
  drink: mount(1.16422563, [.02831836, .09951986, -.08351155], [-.44207017, -.35940459, -1.06159153]),
  ink: mount(.81111693, [.01441458, .10306723, -.09666176], [2.31921548, .36294098, -2.07962028]),
  // Roll the cylindrical mounts in the closed fingers. The pull rings
  // and the printed face then remain visible above the thumb.
  smoke: mount(.86174042, [.03008334, .12499166, -.09959553], [.90251782, .75328198, -1.28153051], 1,
    [0.537997, -0.088093, 0.146664, 0.581987, 0.449033]),
  flash: mount(.83631252, [.03057198, .1240149, -.10012037], [.95505704, .73707332, -1.33248831], 1,
    [0.486491, -0.085647, 0.136129, 0.569829, 0.495499]),
  banana: mount(1.35719188, [.05643978, .12680862, -.11499387], [2.46008223, -.15028447, -2.03819485]),
  bananaPeel: mount(1.11751063, [-.00532643, .09935181, -.09443081], [-.84452048, -.99013823, -1.44036344]),
  chips: mount(1.02372521, [.04492252, .13342253, -.09264586], [2.62035709, .23029274, -2.1169857], .61109905),
  noodles: mount(1.05495032, [.04806322, .14814538, -.09632315], [2.44276834, .41745669, -1.84072065], .80105886),
  phone: mount(.99883809, [.0481872, .13728911, -.07740834], [2.70459034, .32799741, -2.07894591], .4447769),
  gum: mount(1.06220432, [.02312775, .11522643, -.0824673], [2.70886175, -.00178957, -2.33002988], 1.25475797),
  lunch: mount(.94579651, [-.02537065, .13151537, -.09338298], [1.34981348, .72034798, -3.01009235]),
  burger: mount(.9520756, [.03115329, .11221526, -.12249062], [-2.9857616, -.13418979, -1.96617648]),
  plunger: mount(1.16683892, [.02065758, .1015988, -.07321548], [2.94698427, .20553721, -2.52960568]),
};

// The portion meshes use different pivots. Select a socket by dish,
// while the hand retains the same spicy-strip grip.
export const servingFits={
  'hotpotBite-beef': mount(1.49616225, [.00978208, .07943278, -.08824867], [-2.76526216, -.9182934, -1.70700856]),
  'hotpotBite-cabbage': mount(1.52979527, [.01136671, .10286352, -.04055603], [1.4933822, -.26886396, -3.066176]),
  'hotpotBite-lotus': mount(1.46077917, [.0198339, .06667499, -.06055147], [2.00588001, -.15830298, 2.94271233]),
  'hotpotBite-luncheon': mount(1.5226236, [.0056523, .09353724, -.04581342], [2.02526537, -.41038674, -2.7048255]),
  'hotpotBite-meatball': mount(1.49136687, [-.02544336, .10095335, -.09412479], [1.72692473, -.09290847, -1.50375181]),
  'hotpotBite-shiitake': mount(1.40902974, [.00969058, .0710741, -.05738115], [-1.41869819, -1.10198172, -.30509094]),
  'hotpotPlate-beef': mount(.94223052, [.02282822, .14438923, -.05592597], [1.54832734, -.46491887, -3.0385099]),
  'hotpotPlate-cabbage': mount(.95422682, [.02664936, .14299288, -.05696475], [1.5568531, -.48778, -3.03859109]),
  'hotpotPlate-lotus': mount(.95422682, [.02664936, .14299288, -.05696475], [1.5568531, -.48778, -3.03859109]),
  'hotpotPlate-luncheon': mount(.95422682, [.02664936, .14299288, -.05696475], [1.5568531, -.48778, -3.03859109]),
  'hotpotPlate-meatball': mount(.95466046, [.03248322, .15814185, -.06298335], [1.59786026, -.53975407, -3.03641667]),
  'hotpotPlate-shiitake': mount(.95131213, [.03451568, .14902722, -.06373229], [1.5440601, -.42718066, -3.0406048]),
};
