<script setup lang="ts">
const modelValue = defineModel<boolean>({ required: true })

const props = defineProps<{
    disabled?: boolean
}>()

const emit = defineEmits<{
    change: [boolean]
}>()

function onClick() {
    if (props.disabled) return
    modelValue.value = !modelValue.value
    emit('change', modelValue.value)
}
</script>
<template>
    <button @click="onClick"
        class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
        :class="[
            modelValue ? 'bg-indigo-500' : 'bg-slate-700',
            disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        ]">
        <span
            class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
            :class="modelValue ? 'translate-x-6' : 'translate-x-1'"></span>
    </button>
</template>