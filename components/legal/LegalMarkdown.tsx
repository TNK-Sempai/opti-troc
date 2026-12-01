import type { ReactNode } from 'react'

/**
 * Affiche un texte juridique écrit en Markdown simple, sans en changer un mot :
 * titres "## ", paragraphes (lignes jointes par un espace), listes "- ",
 * tableaux "| ... |" et gras "**...**". Aucun HTML n'est interprété.
 */

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={index} className="font-semibold text-charcoal">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    )
  )
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

export function LegalMarkdown({ source }: { source: string }) {
  const blocks = source.replace(/\r\n/g, '\n').trim().split(/\n\s*\n/)

  return (
    <>
      {blocks.map((block, index) => {
        const lines = block.split('\n')

        if (lines[0].startsWith('## ')) {
          return (
            <h3 key={index} className="text-base font-semibold text-pine-teal pt-2">
              {lines[0].slice(3)}
            </h3>
          )
        }

        if (lines[0].startsWith('|')) {
          const [head, , ...rows] = lines
          return (
            <div key={index} className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr>
                    {cells(head).map((cell) => (
                      <th key={cell} scope="col" className="border-b border-light-grey py-2 pr-4 font-semibold text-charcoal">
                        {inline(cell)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {cells(row).map((cell, cellIndex) => (
                        <td key={cellIndex} className="border-b border-light-grey py-2 pr-4 align-top">
                          {inline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }

        if (lines[0].startsWith('- ')) {
          // Un élément commence par "- " ; les lignes suivantes indentées le prolongent.
          const items: string[] = []
          for (const line of lines) {
            if (line.startsWith('- ')) items.push(line.slice(2).trim())
            else items[items.length - 1] += ` ${line.trim()}`
          }
          return (
            <ul key={index} className="list-disc space-y-2 pl-5">
              {items.map((item, itemIndex) => (
                <li key={itemIndex}>{inline(item)}</li>
              ))}
            </ul>
          )
        }

        return <p key={index}>{inline(lines.map((line) => line.trim()).join(' '))}</p>
      })}
    </>
  )
}
