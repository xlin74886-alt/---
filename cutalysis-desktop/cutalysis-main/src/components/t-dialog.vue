<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
    modelValue: boolean
    title?: string
    width?: string | number
}>()

const emit = defineEmits<{
    'update:modelValue': [value: boolean]
}>()

const dialogWidth = computed(() => {
    if (!props.width) return '400px'
    if (typeof props.width === 'number') return `${props.width}px`
    return props.width
})

function close() {
    emit('update:modelValue', false)
}
</script>

<template>
    <Transition name="dialog">
        <div v-if="modelValue" 
            class="fixed inset-0 z-[200] flex items-center justify-center"
            @click.self="close"
        >
            <!-- 背景遮罩 -->
            <div class="absolute inset-0 bg-black/60"></div>
            
            <!-- 对话框内容 -->
            <div class="relative z-10 bg-[#1f2020] rounded-lg shadow-2xl"
                :style="{ width: dialogWidth }"
            >
                <!-- 标题栏 -->
                <div v-if="title" class="px-4 py-3 flex items-center justify-between border-b border-white/10">
                    <div class="text-white font-medium">{{ title }}</div>
                    <div class="w-6 h-6 flex items-center justify-center rounded-md 
                        hover:bg-white/10 cursor-pointer transition-colors"
                        @click="close"
                    >
                        <svg viewBox="0 0 24 24" class="w-5 h-5 text-zinc-400">
                            <path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"/>
                        </svg>
                    </div>
                </div>
                
                <!-- 内容区域 -->
                <div>
                    <slot></slot>
                </div>
                
                <!-- 底部按钮区域 -->
                <div v-if="$slots.footer" class="px-4 py-3 border-t border-gray-700">
                    <slot name="footer"></slot>
                </div>
            </div>
        </div>
    </Transition>
</template>

<style scoped>
.dialog-enter-active,
.dialog-leave-active {
    transition: opacity 0.3s ease;
}

.dialog-enter-active > div,
.dialog-leave-active > div {
    transition: transform 0.3s ease;
}

.dialog-enter-from,
.dialog-leave-to {
    opacity: 0;
}

.dialog-enter-from > div:last-child,
.dialog-leave-to > div:last-child {
    transform: scale(0.95);
}
</style> 