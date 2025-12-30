import { useBus } from "@/store/useBus";
import { onBeforeMount, onMounted, useTemplateRef, watch, type Ref } from "vue";
import useTabStore from "@/store/useTabStore";
import JsMind from 'jsmind'
import { useRoute } from "vue-router";

type MindData = Parameters<JsMind['show']>[0]
type NodeData = MindData['data']

export default function useMind() {
    const bus = useBus()
    const tabStore = useTabStore()
    const { videoName } = useRoute().query

    const mind = useTemplateRef<HTMLElement>('mind')

    let jm: JsMind|null

    const common = {
        async load() {
            bus.emit('showLoading', 'videoInfo', '正在加载思维导图')
            try {
                console.log(useRoute())
                const mindData: MindData = {
                    meta: { name: videoName },
                    format: 'node_tree',
                    data: { id: 'root', topic: videoName as string, children: []}
                }
                const detail = await tabStore.getTabDetail()
                if (detail) {
                    if (detail.summary) {
                        const lines = detail.summary.split('\n');
                        const nodes: NodeData = { id: 'root', topic: 'root', children: [] };
                        const stack: {node: NodeData, indent: number}[] = [{ node: nodes, indent: -1 }]
                        let nodeCount = 0

                        for (const line of lines) {
                            const match = line.match(/^(\s*)([-*]|\d+\.|##)\s+(.+)$/)
                            if (!match) {
                                const content = line.trim();
                                if (content) {
                                    stack[stack.length - 1].node.children?.push({
                                        id: '重点' + ++nodeCount, topic: content
                                    })
                                }
                                continue
                            }
                            const indent = line.startsWith('##') ? -1 : match[1].replace(/\t/g, '    ').length
                            const topic = match[3].replace(/\*\*/g, ''.trim())
                            const node: NodeData = {
                                id: '重点' + ++nodeCount, topic, children: []
                            }
                            if (indent === -1) {
                                nodes.children?.push(node)
                            } else {
                                while (stack.length
                                    && indent <= stack[stack.length - 1].indent
                                ) {
                                    stack.pop()
                                }
                                stack[stack.length - 1].node.children?.push(node)
                            }
                            stack.push({ node, indent })
                        }
                        mindData.data.children?.push({ id: '视频摘要', topic: "视频摘要", direction: 'left', children: nodes.children})
                    }
                        
                    if (detail.syllabus) {
                        console.log( detail.syllabus.trim().split('\n').splice(1))
                        const nodes: NodeData[] = []
                        detail.syllabus.trim().split('\n').splice(1).forEach((v, k, a) => {
                            if (v.includes('###')) {
                                nodes.push({
                                    id: "章节" + k,
                                    topic: v.replace(/((###|\*\*))/, '').trim(),
                                    children: [{
                                        id: "章节" + k+1,
                                        topic: a[k+1].replace(/((###|\*\*))/, '').trim()
                                    }]
                                })
                            }
                        })
                        mindData.data.children?.push({ id: '章节划分', topic: "章节划分", direction: 'right', children: nodes})
                    }
                }
                jm?.show(mindData)
                bus.emit('closeLoading', 'videoInfo')
            } catch (error) {
                console.error('加载思维导图失败:', error)
                bus.emit('closeLoading', 'videoInfo')
                bus.emit('message', '加载思维导图失败', 'error')
            }
        },
    }

    onBeforeMount(() => {
        common.load()
    })

    onMounted(() => {
        jm = new JsMind({
            container: mind.value!,
            editable: false,
            view: { line_style: 'curved', draggable: true }
        })
        common.load()
        // to work a render bug !important
        // mind.value?.style.setProperty('display', 'none')
    })


    return {
        mind,
    }
}