export function path2name(path: string) {
    console.log(path)
    return path.split('\\').pop() || ''
}
