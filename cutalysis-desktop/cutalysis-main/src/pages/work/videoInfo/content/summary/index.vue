<template>
    <div class="relative w-full h-full p-3 min-h-40">
        <div v-html="summary.value" class="prose dark:prose-invert"></div>
        <Loading lid="summary"/>
    </div>
</template>
<script setup lang="ts">
import { reactive } from 'vue'
import useCheckDetailData from '../../composables/useCheckDetailData'
import { getVideoSummary } from '@/service/videoService'
import MarkdownIt from 'markdown-it'
import Loading from '@/views/Loading.vue'

const { checkDetailData: checkSummaryData } = useCheckDetailData('summary', 'summary', getVideoSummary)

const summary = reactive({
    value: '',
    isOpen: true
})

const md = new MarkdownIt()

checkSummaryData().then(res => {
    if (res) {
        console.log(res)
        summary.value = md.render(res)
    }
})
</script>