import React from 'react';
import { ChakraProvider } from '@chakra-ui/react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Select, { readOptions } from './Select';

test('đọc <option> trong mảng và Fragment', () => {
  const options = readOptions(
    <>
      <option value="all">Tất cả</option>
      {[1, 2].map((floor) => <option key={floor} value={floor}>{floor}</option>)}
    </>,
  );
  expect(options.map((o) => o.value)).toEqual(['all', '1', '2']);
});

test('chọn một mục thì gọi onChange với name và value như select gốc', () => {
  const onChange = jest.fn();
  render(
    <ChakraProvider>
      <Select name="status" value="" placeholder="Chọn trạng thái" onChange={(e) => onChange(e.target.name, e.target.value)}>
        <option value="PAID">Đã thanh toán</option>
        <option value="UNPAID">Chưa thanh toán</option>
      </Select>
    </ChakraProvider>,
  );
  const button = screen.getByRole('button');
  expect(button).toHaveTextContent('Chọn trạng thái');
  fireEvent.click(button);
  fireEvent.click(screen.getByText('Đã thanh toán'));
  expect(onChange).toHaveBeenCalledWith('status', 'PAID');
});

test('gõ liền "12" thì nhảy tới mục bắt đầu bằng 12', async () => {
  const pause = (ms) => act(() => new Promise((resolve) => { setTimeout(resolve, ms); }));
  render(
    <ChakraProvider>
      <Select name="apartmentNumber" value="" placeholder="Chọn căn hộ" onChange={() => {}}>
        {['0601', '1001', '1201', '2001'].map((number) => <option key={number} value={number}>{number}</option>)}
      </Select>
    </ChakraProvider>,
  );
  fireEvent.click(screen.getByRole('button'));
  await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Chọn căn hộ$/));
  fireEvent.keyDown(document.activeElement, { key: '1' });
  await pause(100);
  expect(document.activeElement).toHaveTextContent(/^1001$/);
  fireEvent.keyDown(document.activeElement, { key: '2' });
  await pause(100);
  expect(document.activeElement).toHaveTextContent(/^1201$/);
});
