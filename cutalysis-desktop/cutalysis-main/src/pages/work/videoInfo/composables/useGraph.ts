import { useRoute } from "vue-router";
import * as echarts from 'echarts/core';
import {
    GraphicComponent,
    LegendComponent,
    TooltipComponent
} from 'echarts/components';
import { GraphChart } from 'echarts/charts';
import { SVGRenderer } from 'echarts/renderers';
import { getVideoExtract } from "@/service/videoService";
import { useBus } from "@/store/useBus";
import useCheckDetailData from "./useCheckDetailData";
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";
import type { ExtractLink, ExtractNode } from "@/models/core/DTO/VideoServiceDTO";

// 注册必要的 ECharts 组件
echarts.use([
    GraphicComponent,
    LegendComponent,
    TooltipComponent,
    GraphChart,
    SVGRenderer
])

const colors = [
    ['rgb(251, 118, 123)', 'rgb(204, 46, 72)', 'rgba(150, 25, 50, 0.5)'],      // 红色系
    ['rgb(129, 227, 238)', 'rgb(25, 183, 207)', 'rgba(25, 100, 150, 0.5)'],    // 蓝色系
    ['rgb(145, 232, 166)', 'rgb(46, 204, 113)', 'rgba(25, 150, 50, 0.5)'],     // 绿色系
    ['rgb(241, 196, 15)', 'rgb(243, 156, 18)', 'rgba(150, 100, 25, 0.5)'],     // 黄色系
    ['rgb(155, 89, 182)', 'rgb(142, 68, 173)', 'rgba(100, 25, 150, 0.5)'],     // 紫色系
    ['rgb(230, 126, 34)', 'rgb(211, 84, 0)', 'rgba(150, 50, 25, 0.5)']         // 橙色系
]
export default function useGraph() {
    const { videoName } = useRoute().query
    const bus = useBus()
    const { checkDetailData } = useCheckDetailData('extract', 'videoInfo', getVideoExtract)

    const graph = useTemplateRef<HTMLElement>('graph')

    let chartInstance: echarts.ECharts | undefined
    let observer: ResizeObserver | undefined

    onMounted(() => {
        init(graph.value!)
        loadData()
    })

    onBeforeUnmount(() => {
        dispose()
    })

    return {
        graph
    }

    function init(el: HTMLElement) {
        dispose()
        chartInstance = echarts.init(el, 'dark', {renderer: 'svg'})

        observer = new ResizeObserver(() => {
            chartInstance?.resize()
        })
        observer.observe(el)

        chartInstance.setOption({
            tooltip: {
                trigger: 'item',
                backgroundColor: 'rgb(30 41 57)',
                borderColor: 'rgb(63 63 71)',
                textStyle: {
                    color: '#fff'
                },
                formatter: (params: any) => {
                    if (params.dataType === 'node') {
                        return `知识点: ${params.name}`;
                    } else if (params.dataType === 'edge') {
                        return `关系: ${params.data.relation}<br/>${params.data.source} → ${params.data.target}`;
                    }
                    return '';
                }
            },
            series: [{
                name: videoName as string,
                type: 'graph',
                layout: 'force', 
                roam: true,
                label: {
                    show: true,
                    position: 'inside',
                    formatter: '{b}',
                    color: '#fff',
                    fontSize: 16,
                    textShadowBlur: 10,
                    textShadowColor: '#333',
                    textShadowOffsetX: 0,
                    textShadowOffsetY: 0,
                    width: 100,
                    overflow: 'break',
                    lineHeight: 20
                },
                lineStyle: {
                    color: 'target',
                    curveness: 0.3,
                    width: 6
                },
                emphasis: {
                    focus: 'adjacency',
                    lineStyle: {
                        width: 12
                    },
                    edgeSymbolSize: 14
                },
                force: {
                    edgeLength: 500,  // 基准连线长度（数值越大线越长）
                    repulsion: 30000,   // 节点间斥力（数值越大间距越大）
                    gravity: 0.99     // 向心力（数值越小节点越分散）
                },
                edgeSymbol: ['none', 'arrow'],
                edgeSymbolSize: 8,
            }],
            animation: true,
            animationDuration: 1500,
            animationEasingUpdate: 'quinticInOut',
            backgroundColor: 'rgb(16 24 40)',
            legend: {
                show: true,
                textStyle: {
                    fontSize: 14,
                    color: '#fff'
                },
                itemWidth: 20,
                itemHeight: 10,
                borderWidth: 0
            }
        })
    }

    function dispose() {
        if (chartInstance) {
            chartInstance.dispose()
            chartInstance = undefined
        }
        observer?.disconnect()
        observer = undefined
    }

    async function loadData() {
        const extract = await checkDetailData()
        if (!extract) return
        const { nodes, links, categories } = extract
        console.log(nodes, links, categories)

        const nodeConnectionCount: Record<string, ExtractLink[]> = {};
        
        nodes.forEach(node => {
            nodeConnectionCount[node.id] = [];
        })
        
        links.forEach(link => {
            if (nodeConnectionCount[link.source]) {
                nodeConnectionCount[link.source].push(link);
            }
            if (nodeConnectionCount[link.target]) {
                nodeConnectionCount[link.target].push(link);
            }
        });

        // 注册点击事件
        chartInstance?.off('click');
        chartInstance?.on('click', function(params) {
            console.log(params.dataType)
            if (params.dataType === 'node') {
                // 节点点击事件
                const nodeData = params.data as unknown as ExtractNode;
                if (nodeData && nodeData.id && nodeConnectionCount[nodeData.id]) {
                    const connections = nodeConnectionCount[nodeData.id];
                    
                    // 如果节点只有一个连接边，并且边有time属性，则触发同步时间事件
                    if (connections.length === 1 && connections[0].time !== undefined) {
                        const link = connections[0];
                        console.log('节点点击，同步到时间:', link.time);
                        bus.emit('syncTime', Math.floor(link.time));
                    }
                }
            } else if (params.dataType === 'edge') {
                // 边点击事件
                const link = params.data as ExtractLink;
                if (link && link.time) {
                    console.log('边点击，同步到时间:', link.time);
                    bus.emit('syncTime', Math.floor(link.time));
                }
            }
        });

        chartInstance?.setOption({
            tooltip: {
                trigger: 'item',
                backgroundColor: 'rgb(30 41 57)',
                borderColor: 'rgb(63 63 71)',
                textStyle: {
                    color: '#fff'
                },
                formatter: (params: any) => {
                    if (params.dataType === 'node') {
                        const nodeData = params.data as unknown as ExtractNode;
                        if (nodeData && nodeData.id && nodeConnectionCount[nodeData.id]) {
                            const connections = nodeConnectionCount[nodeData.id];
                            let tooltipText = `知识点: ${params.name}`;
                            
                            // 如果节点只有一个连接，且有时间信息，添加提示
                            if (connections.length === 1 && connections[0].time !== undefined) {
                                tooltipText += '<br/>点击跳转到视频时间点';
                            }
                            
                            return tooltipText;
                        }
                        return `知识点: ${params.name}`;
                    } else if (params.dataType === 'edge') {
                        const link = params.data as unknown as ExtractLink;
                        let tooltipText = `关系: ${link.relation}<br/>${link.source} → ${link.target}`;
                        
                        // 如果边有时间信息，添加提示
                        if (link && link.time) {
                            tooltipText += '<br/>点击跳转到视频时间点';
                        }
                        
                        return tooltipText;
                    }
                    return '';
                }
            },
            legend: [
                {
                    // 知识点类别图例
                    data: categories.map((v, i) => ({
                        name: v.name,
                        itemStyle: {
                            color: colors[i % colors.length][1]
                        }
                    })),
                    selected: categories.reduce((acc, curr) => {
                        acc[curr.name] = true;
                        return acc;
                    }, {} as Record<string, boolean>),
                    left: 10,
                    top: 10,
                    show: true,
                    textStyle: {
                        fontSize: 14,
                        color: '#fff'
                    },
                    itemWidth: 15,
                    itemHeight: 10,
                    borderWidth: 0
                },
                {
                    // 关系类型图例
                    data: [
                        {
                            name: '前后置关系 (虚线箭头)',
                            icon: 'line',
                            itemStyle: {
                                color: '#fff'
                            },
                            lineStyle: {
                                type: 'dashed',
                                width: 2
                            }
                        },
                        {
                            name: '父子关系 (实线箭头)',
                            icon: 'line',
                            itemStyle: {
                                color: '#fff'
                            },
                            lineStyle: {
                                type: 'solid',
                                width: 2
                            }
                        },
                        {
                            name: '关联关系 (无箭头)',
                            icon: 'line',
                            itemStyle: {
                                color: '#fff'
                            },
                            lineStyle: {
                                type: 'solid',
                                width: 2
                            }
                        }
                    ],
                    left: 10,
                    bottom: 10,
                    orient: 'vertical',
                    textStyle: {
                        fontSize: 14,
                        color: '#fff'
                    },
                    show: true,
                    itemWidth: 25,
                    itemHeight: 2,
                    borderWidth: 0,
                    padding: 10
                }
            ],
            series: [{
                name: videoName as string,
                data: nodes.map(node => {
                    const connections = nodeConnectionCount[node.id];
                    const hasSingleConnection = connections.length === 1 && connections[0].time !== undefined;
                    
                    return {
                        ...node,
                        // 为只有一个连接边的节点添加特殊样式
                        cursor: hasSingleConnection ? 'pointer' : 'default',
                        itemStyle: (() => {
                            const [c1, c2, c3] = colors[(node.category as number) % colors.length]
                            
                            // 为可点击节点添加特殊效果
                            const style: any = {
                                shadowBlur: 10,
                                shadowColor: c3,
                                shadowOffsetY: 5,
                                color: {
                                    type: 'radial',
                                    x: 0.4,
                                    y: 0.3,
                                    r: 1,
                                    colorStops: [
                                        { offset: 0, color: c1 },
                                        { offset: 1, color: c2 }
                                    ]
                                }
                            };
                            
                            // 如果节点只有一个连接边且有时间，添加特殊的边框
                            if (hasSingleConnection) {
                                style.borderColor = '#fff';
                                style.borderWidth = 2;
                                style.borderType = 'solid';
                            }
                            
                            return style;
                        })()
                    };
                }),
                links: links.map(link => {
                    return {
                        ...link,
                        // 为有时间信息的边添加鼠标手型
                        cursor: link.time !== undefined ? 'pointer' : 'default',
                        // 根据关系类型设置不同的连接线箭头
                        symbol: (() => {
                            switch(link.relation) {
                                case '前后置关系':
                                    return ['none', 'arrow'];
                                case '父子关系':
                                    return ['none', 'arrow'];
                                case '关联关系':
                                default:
                                    return ['none', 'none'];
                            }
                        })(),
                        value: link.relation, // 设置值为关系类型，用于edgeLabel显示
                        symbolSize: 8,
                        emphasis: {
                            lineStyle: {
                                width: 12
                            },
                            symbolSize: 14
                        },
                        label: {
                            show: true,
                            position: 'middle',
                            formatter: ({ data }: { data: any }) => {
                                // 根据关系类型设置不同的显示格式
                                switch(data.relation) {
                                    case '前后置关系':
                                        return '前后置';
                                    case '父子关系':
                                        return '父子';
                                    case '关联关系':
                                    default:
                                        return '关联';
                                }
                            },
                            fontSize: 12,
                            color: '#fff',
                            backgroundColor: 'rgba(50, 50, 50, 0.7)',
                            padding: [3, 6],
                            borderRadius: 3,
                            distance: 3,
                            textBorderWidth: 0,
                            textShadowBlur: 2,
                            textShadowColor: '#000'
                        },
                        lineStyle: (() => {
                            // 根据关系类型设置不同的连线样式
                            switch(link.relation) {
                                case '前后置关系':
                                    return {
                                        type: 'dashed',
                                        width: 5,
                                        curveness: 0.2,
                                        opacity: 0.9
                                    }
                                case '父子关系':
                                    return {
                                        type: 'solid',
                                        width: 4,
                                        curveness: 0.1,
                                        opacity: 0.8
                                    }
                                case '关联关系':
                                default:
                                    return {
                                        type: 'solid',
                                        width: 3,
                                        curveness: 0.3,
                                        opacity: 0.7
                                    }
                            }
                        })()
                    }
                }),
                categories: categories.map((cat, i) => ({
                    ...cat,
                    itemStyle: {
                        color: colors[i % colors.length][1]
                    }
                })),
            }],
        }, false)
    }
}