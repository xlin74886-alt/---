<script setup lang="ts">
import type { LoadingId } from '@/models/common/Ids';
import { useBus } from '@/store/useBus';
import { ref, onUnmounted } from 'vue';

const show = ref(false)
const text = ref('加载中')
const bus = useBus()
const props = defineProps<{
    lid: LoadingId
}>()

const isLoading = ref(false)

const showLoading = (id: string, t: string) => {
    if (id === props.lid) {
        show.value = true
        text.value = t || '加载中'
        isLoading.value = true
    }
}

const hideLoading = (id: string) => {
    if (id === props.lid) {
        isLoading.value = false
        setTimeout(() => {
            show.value = false
        }, 300) // 等待过渡动画完成
    }
}

// 监听事件
let onshow = bus.on('showLoading', showLoading)
let onclose = bus.on('closeLoading', hideLoading)

// 组件卸载时移除事件监听
onUnmounted(() => {
    bus.off('showLoading', onshow)
    bus.off('closeLoading', onclose)
})
</script>

<template>
    <transition name="fade">
        <div v-if="show" class="absolute inset-0 bg-black/60 z-[100] 
        flex flex-col items-center justify-center" @click.prevent>
            <transition name="scale">
                <img src="@/assets/icons/loading.svg" class="w-20" v-if="isLoading">
            </transition>
            <div class="mt-4 text-white">{{ text }}...</div>
        </div>
    </transition>
</template>

<style scoped>
/* 淡入淡出过渡 */
.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}

/* 缩放过渡 */
.scale-enter-active,
.scale-leave-active {
    transition: transform 0.3s ease;
}

.scale-enter-from,
.scale-leave-to {
    transform: scale(0.5);
}
</style>