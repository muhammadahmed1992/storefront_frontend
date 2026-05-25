export function validateComponentName(name: string) {
  if (!name.startsWith("ah-")) {
    return false;
  } return true;
}