import { stack } from '@/data/portfolio';

export function ToolTicker() {
  return (
    <div className="tool-ticker">
      <div className="tool-ticker__viewport">
        <div className="tool-ticker__track" data-tool-ticker>
          {[0, 1].map(copy => (
            <ul className="tool-ticker__group" key={copy} aria-hidden={copy === 1}>
              {stack.map(name => (
                <li className="tool-ticker__item" key={name}>
                  {name}<span className="tool-ticker__separator" aria-hidden="true">✳</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}
