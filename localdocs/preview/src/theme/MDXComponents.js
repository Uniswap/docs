import React, { useState } from 'react';
import OriginalMDXComponents from '@theme-original/MDXComponents';

// A webpack context allows the generated file to be absent on a clean checkout.
const routeFiles = require.context('../', true, /^\.\/generated\/routes\.json$/);
const routes = routeFiles.keys().includes('./generated/routes.json')
  ? routeFiles('./generated/routes.json')
  : {};

function resolveHref(href) {
  if (typeof href !== 'string') return href;
  const match = href.match(/^(?:https:\/\/developers\.uniswap\.org)?(\/docs(?:\/[^?#]*)?)([?#].*)?$/);
  if (!match) return href;
  const path = match[1];
  const suffix = match[2] || '';
  const normalized = path.replace(/\/$/, '') || '/';
  const entry = Array.isArray(routes)
    ? (routes.includes(path) || routes.includes(normalized) ? path : undefined)
    : (Object.prototype.hasOwnProperty.call(routes, path) ? routes[path] : routes[normalized]);
  const local = entry === true ? path : entry;
  return typeof local === 'string' && local.startsWith('/') && !local.startsWith('//')
    ? local + suffix
    : `https://developers.uniswap.org${path}${suffix}`;
}

const labels = { customlinking: '自定义链接', api: 'API', sdk: 'SDK', solidity: 'Solidity' };

function ImplementationTabs({ children, ...props }) {
  const panels = React.Children.toArray(children).filter((child) => React.isValidElement(child) && child.props.value);
  const [selected, setSelected] = useState(panels[0]?.props.value);
  return <div {...props}>
    <div className="pilot-tabs" aria-label="选择实现方式">
      {panels.map((panel) => <button key={panel.props.value} type="button" aria-pressed={selected === panel.props.value} onClick={() => setSelected(panel.props.value)}>{panel.props.label || panel.props.title || labels[panel.props.value] || panel.props.value}</button>)}
    </div>
    {panels.map((panel) => <div key={panel.props.value} hidden={selected !== panel.props.value}>{panel}</div>)}
  </div>;
}
function ImplementationTab({ children }) { return <>{children}</>; }
function Callout({ title, type = 'note', children, className = '', ...props }) {
  return <aside {...props} className={`pilot-callout pilot-callout--${type} ${className}`}>
    {title && <strong>{title}</strong>}{children}
  </aside>;
}
function HelpCenter({ children }) {
  return <span title="官方帮助表单地址尚未确认">{children}（帮助链接待确认）</span>;
}
function SiteLink({ href, children, ...props }) {
  return <a href={resolveHref(href)} {...props}>{children}</a>;
}
function FaqAnswer({ children, ...props }) { return <div {...props}>{children}</div>; }
function Cards({ children, className = '', ...props }) {
  return <div {...props} className={`preview-cards ${className}`}>{children}</div>;
}
function Card({ title, href, description, children, className = '', ...props }) {
  const content = <>{title && <strong>{title}</strong>}{description && <p>{description}</p>}{children}</>;
  return href
    ? <SiteLink {...props} href={href} className={`preview-card ${className}`}>{content}</SiteLink>
    : <div {...props} className={`preview-card ${className}`}>{content}</div>;
}
function Steps({ children, ...props }) { return <ol {...props}>{children}</ol>; }
function Step({ children, ...props }) { return <li {...props}>{children}</li>; }

export default { ...OriginalMDXComponents, a: SiteLink, FaqAnswer, Cards, Card, Steps, Step, ImplementationTabs, ImplementationTab, Tab: ImplementationTab, Callout, HelpCenter };
