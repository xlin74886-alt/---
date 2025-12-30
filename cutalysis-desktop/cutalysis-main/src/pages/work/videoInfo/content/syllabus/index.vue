<template>
    <div class="relative w-full h-full p-3 min-h-40">
        <div v-html="syllabus.value" class="prose dark:prose-invert" @click="onSyllabusClick"></div>
        <Loading lid="syllabus"/>
    </div>
</template>
<script setup lang="ts">
import { reactive } from 'vue'
import useCheckDetailData from '../../composables/useCheckDetailData'
import { getVideoSyllabus } from '@/service/videoService'
import MarkdownIt from 'markdown-it'
import { useBus } from '@/store/useBus'
import Loading from '@/views/Loading.vue'

const bus = useBus()
const { checkDetailData: checkSyllabusData } = useCheckDetailData('syllabus', 'syllabus', getVideoSyllabus)

const syllabus = reactive({
    value: '',
    isOpen: true
})

const md = new MarkdownIt()

checkSyllabusData().then(res => {
    if (res) {
        const replaced = res
            .replace(/章节内容\n/g, '')
            .replace(/(\d\d:\d\d)/g, (match) => {
                const sec = match.split(':')
                    .map(Number)
                    .reduce((p, v, k) => p + v * (k || 60), 0)
                    -1
                const str = `${Math.floor(sec/60).toFixed(0).padStart(2, '0')}:${(sec%60).toString().padStart(2, '0')}`
                return `[${str}](#syllabus${str})`
            })
        console.log(replaced)
        syllabus.value = md.render(replaced)
    }
})

function onSyllabusClick(e: Event) {
    if ((e.target as HTMLElement).tagName === 'A') {
        const a = e.target as HTMLAreaElement
        e.preventDefault()
        const hash = a.getAttribute('href')?.substring(9)
        if (hash) {
            console.log('点击了时间锚点:', hash)
            bus.emit('syncTime', hash.split(':')
                .map(Number)
                .reduce((p, v, k) => p + v * (k || 60), 0)
            )
        }
    }
}
</script>