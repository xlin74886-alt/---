<script lang="ts" setup>
import type { DetailTreeNodeVO } from '@/models/core/VO/DetailTreeVO';
import { useBus } from '@/store/useBus';
import type { Component } from 'vue';
import { watch, onMounted, ref, onBeforeMount } from 'vue';

const props = defineProps<{
    node: DetailTreeNodeVO,
    level: number,
    slot?: Component
}>()

const emit = defineEmits<{
    endClick: [string]
}>()

defineSlots<{
    [key: `node-${string}`]: (props: { status: string }) => any
}>()

function updateStatus() {
    if (!props.node.nodes) return
    
    const allChildren = props.node.nodes || []
    if (allChildren.length === 0) return

    let hasPending = false
    let hasCompleted = false
    for (const child of allChildren) {
        if (child.status === 'pending') {
            hasPending = true
        } else if (child.status === 'completed') {
            hasCompleted = true
        } else if (child.status === 'processing') {
            props.node.status = 'processing'
            return
        }
        if (hasPending && hasCompleted) {
            props.node.status = 'processing'
            return
        }
    }
    props.node.status = hasPending ? 'pending' : 'completed'
}

watch(() => (props.node.nodes || []).map(r => r.status), () => {
    updateStatus()
}, { deep: true })

onBeforeMount(() => {
    if (props.node.nodes) {
        props.node.nodes.sort((a, b) => {
            if (a.nodes && !b.nodes) return -1
            if (!a.nodes && b.nodes) return 1
            return 0
        })
    }
})

onMounted(() => {
    updateStatus()
})

const isOpen = ref(true)
const bus = useBus()

function onClick() {
    isOpen.value = !isOpen.value
}

function onEndClick(data?: [number, number], name?: string) {
    if (data) {
        bus.emit('syncTime', data![0])
    }
    if (name) {
        console.log('endclick', name)
        emit('endClick', name)
    }
}
</script>
<template>
    <div class="flex flex-col w-full shrink-0 text-sm text-gray-200">
        <div class="relative flex gap-2 items-center py-0.5"
            :style="{'padding-left': `${level * 16}px`}"
            @click="onClick"    
        >
            <img src="@/assets/icons/topbar/chevron.png" class="w-4 h-4"
                :class="{ '-rotate-90': !isOpen}"
            >
            <div class="text-nowrap">{{ node.name }}</div>
            <component v-if="slot" :is="slot" v-bind="{ status: node.status}"/>
            <slot :name="`node-${node.name}`" :status="node.status" />
            <t-ripple />
        </div>
        <div class="relative" v-show="isOpen">
            <template v-if="node.nodes" v-for="v in node.nodes">
                <t-tree v-if="v.nodes?.length" 
                    :node="v" 
                    :level="level + 1" 
                    :slot="slot"
                    @endClick="(name) => emit('endClick', name)" />

                <div v-else
                    class="flex items-center gap-2 py-0.5 relative text-nowrap"
                    @click="onEndClick(v.data, v.name)"
                    :class="{'cursor-pointer': v.data}"
                    :style="{'padding-left': `${level * 16 + 32}px`}"
                >
                    {{ v.name }}
                    <component v-if="slot" :is="slot" v-bind="{ status: v.status}"/>
                    <t-ripple />
                </div>
                
                <div class="absolute top-0 w-[1px] h-full bg-gray-700" :style="{'left': `${level * 16 + 4}px`}"></div>
            </template>
        </div>
    </div>
</template>