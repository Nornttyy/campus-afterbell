// A pupil is fixed *inside* each convex white. Measure distance to the
// viewing line through that point, in the original model's units. The
// surface, eyelids and head still move together. No gaze target or clock.
export const pupilProjection = `
vec2 insetPupil350(mat4 headToView, vec3 point, vec3 center, float unit){
 vec3 anchor=(headToView*vec4(center*unit,1.)).xyz;
 vec3 ray=isOrthographic ? vec3(0.,0.,1.) : -anchor*inversesqrt(max(dot(anchor,anchor),1e-12));
 mat3 axes=mat3(headToView);
 vec3 vertical=axes[1];
 vec3 right=cross(vertical,ray);
 right*=inversesqrt(max(dot(right,right),1e-12));
 vec3 delta=axes*(point-center)*inversesqrt(max(dot(vertical,vertical),1e-12));
 return vec2(dot(delta,right),dot(delta,cross(ray,right)));
}
`;
