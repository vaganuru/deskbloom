// Test mode lets testers pretend it is another day or time, add sample history and
// reset today. It is on while developing, and in a build only when VITE_TEST_MODE=1.
export function testMode() {
  const flag = import.meta.env.VITE_TEST_MODE
  if (flag === '1') return true
  if (flag === '0') return false
  return Boolean(import.meta.env.DEV)
}
