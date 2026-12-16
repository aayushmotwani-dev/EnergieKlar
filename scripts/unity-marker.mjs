// The app offers the Unity view only on pages that carry this marker.
export function markUnity(html) {
  const marked = html.replace(
    /^(<!doctype html>\s*<html lang="de"[^>]*)>/i,
    "$1 data-unity>",
  );
  if (marked === html) throw Error("The page has no unmarked <html> tag");
  return marked;
}
