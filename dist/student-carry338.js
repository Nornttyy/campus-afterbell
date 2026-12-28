// The original spicy-strip grip on the 317 student hand, including thumb
// abduction and opposition. Only the two cylinders change thumb opposition.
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
  snack: mount(.73, [.01202, .08582, -.05528], [3.055985, .026803, -2.044266]),
  drink: mount(1.034207, [-0.015265, 0.078143, -0.081726], [-0.422211, -0.347014, -1.024265]),
  ink: mount(0.674569, [0.015992, 0.10368, -0.083437], [2.346313, 0.346909, -2.026598]),
  // Roll the cylindrical mounts in the closed fingers. The pull rings
  // and the printed face then remain visible above the thumb.
  smoke: mount(0.785712, [0.025377, 0.120432, -0.0944], [0.8883014, 0.7855754, -1.3095767], 1,
    [0.537997, -0.088093, 0.146664, 0.581987, 0.449033]),
  flash: mount(0.748869, [0.025377, 0.120432, -0.0944], [0.8883014, 0.7855754, -1.3095767], 1,
    [0.486491, -0.085647, 0.136129, 0.569829, 0.495499]),
  banana: mount(1.1549129, [0.0484869, 0.1152642, -0.1052429], [2.3254439, -0.234416, -2.0557733]),
  bananaPeel: mount(0.9615467, [0.0026237, 0.1111083, -0.0912928], [-1.1378143, -0.8949483, -1.722651]),
  chips: mount(0.756, [0.0082821, 0.0866576, -0.0582231], [3.0621728, 0.0672055, -2.1379435], 0.1259845),
  noodles: mount(0.764, [0.0210184, 0.0948511, -0.0589758], [3.0267617, 0.0873301, -1.9628541], 0.1865527),
  phone: mount(0.823354, [0.010612, 0.104435, -0.064803], [3.12247, 0.089689, -1.760617], 0.379),
  gum: mount(0.8898883, [0.015052, 0.1195422, -0.0666396], [2.9785476, 0.1528424, -2.1596922], 1.2547579),
  lunch: mount(0.805459, [-0.025193, 0.112758, -0.087154], [1.397761, 0.48871, -3.011872]),
  burger: mount(0.7710985, [0.025304, 0.1059391, -0.1053123], [3.0712696, -0.0405655, -1.9561038]),
  plunger: mount(1.034648, [0.0060324, 0.0910117, -0.0736614], [-3.1413253, -0.1310896, -2.6368727]),
};

// The portion meshes use different pivots. Select a socket by dish,
// while the hand retains the same spicy-strip grip.
export const servingFits={
  'hotpotBite-beef': mount(1.1471, [0.017012, 0.096016, -0.078162], [-2.955686, -0.870443, -1.532199]),
  'hotpotBite-cabbage': mount(1.167968, [0.013897, 0.093125, -0.045273], [1.423415, -0.070999, 2.805313]),
  'hotpotBite-lotus': mount(1.116922, [0.024686, 0.073759, -0.055148], [2.15652, -0.169643, 3.062062]),
  'hotpotBite-luncheon': mount(1.170526, [0.008074, 0.091335, -0.053062], [2.249981, -0.88899, -2.630399]),
  'hotpotBite-meatball': mount(1.146801, [-0.027814, 0.091923, -0.067822], [1.69114, -0.157126, -1.697666]),
  'hotpotBite-shiitake': mount(1.084145, [0.023938, 0.080452, -0.050635], [-1.489633, -1.148326, -0.246455]),
  'hotpotPlate-beef': mount(0.792469, [0.014644, 0.14229, -0.057088], [1.624331, -0.565641, -3.03398]),
  'hotpotPlate-cabbage': mount(0.801458, [0.015063, 0.138289, -0.058301], [1.614914, -0.53379, -3.036843]),
  'hotpotPlate-lotus': mount(0.801458, [0.015063, 0.138289, -0.058301], [1.614914, -0.53379, -3.036843]),
  'hotpotPlate-luncheon': mount(0.801458, [0.015063, 0.138289, -0.058301], [1.614914, -0.53379, -3.036843]),
  'hotpotPlate-meatball': mount(0.801458, [0.020838, 0.147163, -0.063303], [1.614914, -0.53379, -3.036843]),
  'hotpotPlate-shiitake': mount(0.801458, [0.020881, 0.147158, -0.063768], [1.614914, -0.53379, -3.036843]),
};
