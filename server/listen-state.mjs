// Pure predicates shared by both listen loops. No model, I/O or session state.
export const bare = (v) => v.replace(/^（你在「[^」]*」作客[^）]*）\s*/, "");
export const quietReport = (v) => bare(v).startsWith("很安靜");
