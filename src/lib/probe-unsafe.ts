const reply = () => 'ok'
const value = () => {
  return reply
}
`standalone`
export const answer = typeof value()
