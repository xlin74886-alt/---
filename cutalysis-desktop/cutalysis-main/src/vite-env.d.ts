/// <reference types="vite/client" />
declare module 'jsmind' {
  interface JsMindOptions {
    container: string | HTMLElement;
    editable?: boolean;
    mode?: string;
    view?: {
      line_width?: number;
      line_color?: string;
      line_style?: 'straight'|'curved'
      draggable?: boolean
    };
    // 添加其他选项类型
  }

  interface NodeData {
    id: string;
    topic: string;
    expanded?: boolean;
    direction?: string;
    children?: NodeData[];
    data?: any;
  }

  class jsMind {
    constructor(options: JsMindOptions);
    show(mind_data: { meta?: any; format?: string; data: NodeData }): void;
    get_data(format?: string): string;
    get_node(nodeid: string): any;
    add_node(parentid: string, nodeid: string, topic: string, data?: any): void;
    update_node(nodeid: string, topic: string): void;
    remove_node(nodeid: string): void;
    select_node(nodeid: string): void;
    refresh(): void;
    // 添加其他方法声明
  }

  export = jsMind;
}