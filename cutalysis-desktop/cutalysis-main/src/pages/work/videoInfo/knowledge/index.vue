<script lang="ts" setup>
import "jsmind/style/jsmind.css";
import "@/assets/css/jsmind-dark.css";
import { onMounted, ref } from 'vue'
import Loading from '@/views/Loading.vue'
import SubNav from '@/views/VideoInfo/SubNav.vue'
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()

const tabList = [{
    name: '知识图谱',
    path: 'graph'
}, {
    name: '思维导图',
    path: 'mind'
}, {
    name: 'PPT',
    path: 'ppt'
}]
const tabIndex = ref(0)

function onTabClick(index: number) {
    router.push({
        path: '/work/videoinfo/knowledge/' + tabList[index].path,
        query: route.query
    })
}

onMounted(() => {
    if (route.path === '/work/videoinfo/knowledge') {
        onTabClick(0)
    } else {
        const path = route.path.split('/')[4]
        const index = tabList.findIndex(v => v.path === path)
        if (index < 0) return
        tabIndex.value = index
    }
})
</script>

<template>
    <div class="relative w-full h-full flex flex-col items-center overflow-hidden">
        <SubNav :tabList="tabList" v-model="tabIndex" @click="onTabClick" />
        <router-view />
        <Loading lid="videoInfo" />
    </div>
</template>

<style>
.rel-node-peel {
    cursor: pointer;
}
</style> 