// Preserve the assets but restrict selection, including old lobby and solo requests.
export const TEACHER_APPEARANCES=Object.freeze(['male']);
export const resolveTeacherAppearance=value=>TEACHER_APPEARANCES.includes(value)?value:TEACHER_APPEARANCES[0];

// Normalise an older host's appearance for both HUD and scene. Leave
// shared snapshots untouched. Current rooms keep the allocation-free path.
export function activeTeacherSnapshot(state){
 const teacher=state?.teacher;
 if(!teacher||TEACHER_APPEARANCES.includes('doubao')||
    (teacher.variant!=='doubao'&&teacher.appearance!=='doubao'))return state;
 return {...state,teacher:{...teacher,variant:'male',appearance:'male'}};
}
