import { postAiSearch } from "@/service/konwBaseService"
import { useBus } from "@/store/useBus"
import useCourseStore from "@/store/useCourseStore"
import MarkdownIt from "markdown-it"
import { nextTick, ref, useTemplateRef } from "vue"

export default function useRag() {
    const search = ref('')
    const courseStore = useCourseStore()
    const bus = useBus()
    const result = ref('')
    const loading = ref(false)
    const regResult = useTemplateRef<HTMLDivElement>('ragResult')
    
    let timer = 0
    let hardStop = false

    const common = {
        useProcessChunk(reader: ReadableStreamDefaultReader<Uint8Array<ArrayBufferLike>>) {
            const decoder = new TextDecoder()
            let answer = ''
            let ind = 0
            let tmp = ''
            const processChunk = async (res: ReadableStreamReadResult<Uint8Array>): Promise<void> => {
                if (res.done) return Promise.resolve();
                if (hardStop) return Promise.resolve();
                const text = decoder.decode(res.value);
                const lines = text.split('\n');
                let message = '';
                for (const line of lines) {
                    if (!line.trim()) continue;
                    try {
                        const jsonStr = line.replace('data: data: ', '');
                        const data = JSON.parse(jsonStr);
                        if (Array.isArray(data)) {
                            clearInterval(timer)
                            break
                        }
                        if (data.response) {
                            message += data.response;
                        }
                    } catch (e) {
                        console.warn('无法解析JSON:', line);
                    }
                }
                if (message) {
                    tmp += message
                    timer = window.setInterval(() => {
                        if (ind < tmp.length) {
                            answer += tmp[ind++]
                            answer = answer.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\//g, '#')
                            result.value = md.render(answer)
                        }
                    }, 40)
                    common.toScrollBottom()

                }
                return reader.read().then(processChunk);
            }
            return processChunk
        },
        toScrollBottom() {
            nextTick(() => {
                regResult.value?.scrollTo({ top: regResult.value.scrollHeight, behavior: 'smooth' })
            })
        }
    }
    const md = new MarkdownIt()

    return {
        search,
        result,
        loading,

        aiSearch,
        closeSearch,
        onAInResClick
    }

    async function aiSearch() {
        try {
            if (search.value.trim() === '') {
                return
            }
            result.value = ''
            loading.value = true
            hardStop = false
            const course = await courseStore.getCourse()
            if (!course) {
                throw new Error('课程不存在')
            }
            const response = await postAiSearch(search.value, course!.project.knowledge.id)
            const reader = response.body?.getReader()
            if (!reader) {
                throw new Error('无法读取响应流')
            }
            const processChunk = common.useProcessChunk(reader)
            reader.read().then(processChunk)
            common.toScrollBottom()
        } catch (error) {
            console.error(error)
            bus.emit('message', 'AI检索失败', 'error')
        } finally {
            loading.value = false
        }
    }

    function closeSearch() {
        hardStop = true
        setTimeout(() => {
            search.value = ''
            result.value = ''
            loading.value = false
        }, 100)
    }

    function onAInResClick(e: MouseEvent) {
        e.preventDefault()
        const target = e.target as HTMLElement
        if (target.tagName !== 'A') {
            return
        }
        const href = target.getAttribute('href')
        if (!href) {
            return
        }
        if (href.startsWith('http')) {
            window.open(href, '_blank')
            return
        }
        let [videoname, mm, ss] = href.split(':')
        if (videoname && mm && ss) {
            videoname = videoname.trim().replace(/\*/g, '').split('.')[0]
            bus.emit('positioningVideoTime', videoname, parseInt(mm) * 60 + parseInt(ss))
        }
    }
}