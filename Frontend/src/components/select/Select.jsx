import React, { Children, Fragment, forwardRef, isValidElement, useCallback, useRef, useState } from 'react';
import {
  Box,
  Flex,
  Icon,
  Menu,
  MenuButton,
  MenuItemOption,
  MenuList,
  Portal,
  Text,
  chakra,
  useColorModeValue,
  useFormControl,
  useMultiStyleConfig,
} from '@chakra-ui/react';
import { MdCheck, MdKeyboardArrowDown } from 'react-icons/md';

// Các thuộc tính về vị trí và kích thước thuộc về khung ngoài, phần còn lại là kiểu của ô chọn
const LAYOUT_PROPS = [
  'w', 'width', 'minW', 'minWidth', 'maxW', 'maxWidth', 'flex', 'flexShrink', 'display',
  'm', 'mt', 'mb', 'ml', 'mr', 'ms', 'me', 'mx', 'my',
];

/** Đọc các thẻ <option> con, kể cả khi nằm trong mảng hoặc Fragment. */
export const readOptions = (children) =>
  Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return [];
    if (child.type === Fragment) return readOptions(child.props.children);
    if (child.type !== 'option') return [];
    const { value, children: label, disabled } = child.props;
    return [{ value: String(value ?? label ?? ''), label: label ?? value, disabled: Boolean(disabled) }];
  });

// MenuButton tự đặt id riêng; dùng lại id của ô nhập để <label htmlFor> trỏ đúng
const FieldButton = forwardRef(({ fieldId, id, ...rest }, ref) => (
  <chakra.button ref={ref} type="button" {...rest} id={fieldId || id} />
));
FieldButton.displayName = 'FieldButton';

/**
 * Ô chọn dùng thay cho Select của Chakra, danh sách thả xuống có kiểu giống bảng Thông báo.
 * Nhận cùng thuộc tính: name, value, placeholder, onChange(e) với e.target.name / e.target.value và các thẻ <option>.
 */
const Select = forwardRef(function Select(
  {
    id, name, value, placeholder, onChange, children, size, variant,
    isDisabled, isReadOnly, isRequired, isInvalid, ...rest
  },
  ref,
) {
  const styles = useMultiStyleConfig('Select', { size, variant });
  const field = useFormControl({ id, isDisabled, isReadOnly, isRequired, isInvalid });
  const selectedRef = useRef(null);
  const [insideModal, setInsideModal] = useState(false);
  const rootRef = useCallback((node) => {
    if (node) setInsideModal(Boolean(node.closest('.chakra-modal__content')));
  }, []);

  const mutedColor = useColorModeValue('secondaryGray.600', 'whiteAlpha.700');
  const selectedBg = useColorModeValue('gray.100', 'whiteAlpha.200');
  const checkColor = useColorModeValue('brand.500', 'white');

  const layoutProps = {};
  const fieldProps = {};
  Object.entries(rest).forEach(([key, val]) => {
    (LAYOUT_PROPS.includes(key) ? layoutProps : fieldProps)[key] = val;
  });

  const options = readOptions(children);
  if (placeholder) options.unshift({ value: '', label: placeholder, isPlaceholder: true });
  const current = String(value ?? '');
  // Giống <select> gốc: giá trị không có trong danh sách thì hiện lựa chọn đầu tiên
  const selected = options.find((option) => option.value === current) || options[0];

  const choose = (option) => {
    if (option.value === current || !onChange) return;
    const target = { id: field.id, name, value: option.value, type: 'select-one' };
    onChange({ target, currentTarget: target, type: 'change', preventDefault() {}, stopPropagation() {}, persist() {} });
  };

  const list = (
    <MenuList minW="max(100%, 150px)" zIndex="popover">
      <Box
        maxH="260px"
        overflowY="auto"
        sx={{
          '@supports not selector(::-webkit-scrollbar)': { scrollbarWidth: 'thin' },
          '&::-webkit-scrollbar': { width: '6px' },
          '&::-webkit-scrollbar-thumb': { background: 'rgba(135, 140, 189, 0.4)', borderRadius: '6px' },
        }}
      >
        {options.map((option, index) => {
          const isSelected = option === selected;
          return (
            <MenuItemOption
              key={`${option.value}-${index}`}
              ref={isSelected ? selectedRef : undefined}
              type="radio"
              isChecked={isSelected}
              icon={null}
              isDisabled={option.disabled}
              onClick={() => choose(option)}
              bg={isSelected ? selectedBg : undefined}
              mb={index === options.length - 1 ? '0px' : '4px'}
            >
              <Flex w="100%" align="center" justify="space-between" gap="8px">
                <Text as="span" fontSize="sm" textAlign="start" color={option.isPlaceholder ? mutedColor : undefined}>
                  {option.label}
                </Text>
                {isSelected && !option.isPlaceholder && <Icon as={MdCheck} color={checkColor} boxSize="16px" />}
              </Flex>
            </MenuItemOption>
          );
        })}
      </Box>
    </MenuList>
  );

  return (
    <Box ref={rootRef} w="100%" position="relative" {...layoutProps}>
      <Menu matchWidth isLazy initialFocusRef={selectedRef} gutter={6}>
        <MenuButton
          as={FieldButton}
          ref={ref}
          fieldId={field.id}
          name={name}
          disabled={field.disabled || field.readOnly}
          aria-invalid={field['aria-invalid']}
          __css={{
            ...styles.field,
            display: 'flex',
            alignItems: 'center',
            textAlign: 'start',
            paddingEnd: '12px',
          }}
          {...fieldProps}
        >
          <Flex as="span" align="center" justify="space-between" gap="8px">
            <Text as="span" noOfLines={1} color={selected?.isPlaceholder ? mutedColor : undefined}>
              {selected?.label}
            </Text>
            <Icon as={MdKeyboardArrowDown} boxSize="20px" flexShrink={0} />
          </Flex>
        </MenuButton>
        {/* Trong hộp thoại phải nằm cùng khung với hộp thoại, nếu không sẽ không cuộn được danh sách */}
        {insideModal ? list : <Portal>{list}</Portal>}
      </Menu>
    </Box>
  );
});

export default Select;
