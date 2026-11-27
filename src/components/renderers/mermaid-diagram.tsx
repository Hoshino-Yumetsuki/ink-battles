"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { PeleError, render } from "pele"
import { useId, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface MermaidDiagramProps {
  chart: string
  title?: string
}

export default function MermaidDiagram({ chart, title = "结构图" }: MermaidDiagramProps) {
  const idPrefix = useId()
  const [open, setOpen] = useState(false)
  const diagram = useMemo(() => {
    if (!chart?.trim()) return { error: "图表代码为空。" }
    try {
      return render(chart, { idPrefix, responsive: false, links: false, images: false })
    } catch (cause) {
      if (!(cause instanceof PeleError)) return { error: "无法渲染这张图表。" }
      const reason = {
        syntax: "图表语法有误",
        semantic: "图表定义有误",
        limit: "图表超出渲染限制",
        "unsupported-diagram": "不支持的图表类型"
      }[cause.code]
      return {
        error: cause.line
          ? `${reason}（第 ${cause.line} 行，第 ${cause.column} 列）。`
          : `${reason}。`,
        detail: cause.message
      }
    }
  }, [chart, idPrefix])

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {"error" in diagram ? (
          <div className="text-sm">
            <p className="text-destructive" role="status">
              {diagram.error}
            </p>
            {chart?.trim() && (
              <details className="mt-2">
                <summary className="cursor-pointer">查看错误详情和原始代码</summary>
                {diagram.detail && (
                  <pre className="mt-2 overflow-x-auto text-xs">{diagram.detail}</pre>
                )}
                <pre className="mt-2 overflow-x-auto rounded bg-muted p-2 text-xs">{chart}</pre>
              </details>
            )}
          </div>
        ) : (
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger
              className="flex min-h-50 w-full cursor-zoom-in items-center justify-center hover:opacity-80"
              aria-label={`放大查看：${title}`}
            >
              <span
                className="block max-w-full [&>svg]:h-auto [&>svg]:max-w-full"
                style={{ width: diagram.width, aspectRatio: `${diagram.width}/${diagram.height}` }}
                dangerouslySetInnerHTML={{ __html: open ? "" : diagram.svg }}
              />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80" />
              <Dialog.Content
                className="fixed inset-0 z-50 m-auto flex h-[90dvh] w-[90vw] flex-col gap-4 rounded-lg bg-card p-4 text-card-foreground sm:p-8"
                aria-describedby={undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <Dialog.Title className="font-semibold">{title}</Dialog.Title>
                  <Dialog.Close
                    className="size-10 shrink-0 cursor-pointer rounded-full bg-muted text-2xl"
                    aria-label="关闭预览"
                  >
                    ×
                  </Dialog.Close>
                </div>
                <div className="min-h-0 flex-1 overflow-auto">
                  <div
                    className="h-full [&>svg]:h-full [&>svg]:w-full"
                    style={{ minWidth: diagram.width, minHeight: diagram.height }}
                    dangerouslySetInnerHTML={{ __html: diagram.svg }}
                  />
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        )}
      </CardContent>
    </Card>
  )
}
