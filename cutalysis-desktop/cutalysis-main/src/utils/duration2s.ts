export default function duration2s(duration: string) {
    const [m, s] = duration.split(':')
    return parseInt(m) * 60 + parseFloat(s)
}