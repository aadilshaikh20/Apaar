import { render, screen } from '@testing-library/react';
import { Badge, Pager, Stat, Table } from './ui';

test('Stat shows label and value', () => {
  render(<Stat label="Institutions" value={42} />);
  expect(screen.getByText('42')).toBeInTheDocument();
  expect(screen.getByText('Institutions')).toBeInTheDocument();
});
test('Table shows empty message and rows', () => {
  const cols = [{ label: 'Name', key: 'name' }];
  const { rerender } = render(<Table columns={cols} rows={[]} empty="Nothing here" />);
  expect(screen.getByText('Nothing here')).toBeInTheDocument();
  rerender(<Table columns={cols} rows={[{ id: 1, name: 'Asha' }]} />);
  expect(screen.getByText('Asha')).toBeInTheDocument();
});
test('Pager hidden for a single page and visible otherwise', () => {
  const { container, rerender } = render(<Pager data={{ page: 1, pages: 1, total: 3 }} onPage={() => {}} />);
  expect(container).toBeEmptyDOMElement();
  rerender(<Pager data={{ page: 1, pages: 3, total: 50 }} onPage={() => {}} />);
  expect(screen.getByText(/Page 1 of 3/)).toBeInTheDocument();
});
test('Badge renders its label', () => { render(<Badge>HIGH</Badge>); expect(screen.getByText('HIGH')).toBeInTheDocument(); });
