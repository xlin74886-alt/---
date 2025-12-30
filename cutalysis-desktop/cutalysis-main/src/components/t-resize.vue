<template>
    <div class="bg-transparent absolute select-none z-60 transition-colors hover:bg-blue-600"
        :class="[
            isMouseDown
            ? '!bg-blue-600'
            : '',
            {
                top: '-top-0.5 left-0 w-full h-1 cursor-ns-resize',
                bottom: '-bottom-0.5 left-0 w-full h-1 cursor-ns-resize',
                left: '-left-0.5 top-0 w-1 h-full cursor-ew-resize',
                right: '-right-0.5 top-0 w-1 h-full cursor-ew-resize',
            }[props.position]
        ]"
        :draggable="false"
        @mousedown="handleMouseDown"
        ref="el">
        
    </div>
</template>
<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';

const props = defineProps<{
    position: 'top'|'bottom'|'left'|'right'
}>()
const emit = defineEmits<{
    'move': [MouseEvent]
}>()

const el = ref<HTMLElement>()

const isMouseDown = ref(false)

const isHorizontal = computed(() => props.position === 'left' || props.position === 'right')

function handleMouseDown() {
    isMouseDown.value = true
    document.body.classList.add(isHorizontal ? 'cursor-ns-resize' : 'cursor-ew-resize')
}

function handleMouseMove(e: MouseEvent) {
    if (isMouseDown.value) {
        emit('move', e)
    }
}

function handleMouseUp() {
    isMouseDown.value = false
    document.body.classList.remove(isHorizontal ? 'cursor-ns-resize' : 'cursor-ew-resize')
}

onMounted(() => {
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
})

onUnmounted(() => {
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('mouseup', handleMouseUp)
})
</script>
<style>
    
</style>