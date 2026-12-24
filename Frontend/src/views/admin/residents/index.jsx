import * as React from 'react';
import {
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
  FormLabel,
  Icon,
  IconButton,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Spinner,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tooltip,
  Tr,
  useColorModeValue,
  useDisclosure,
  useToast,
} from '@chakra-ui/react';
import { WarningIcon } from '@chakra-ui/icons';
import { FiCheckSquare, FiDownload, FiFilter, FiPlus, FiTrash2, FiUpload, FiXSquare } from 'react-icons/fi';
import { MdDelete, MdEdit, MdVisibility } from 'react-icons/md';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import Card from 'components/card/Card';
import ImportExcelModal from 'components/importExcel/ImportExcelModal';
import Menu from 'components/menu/TableMenu';
import Select from 'components/select/Select';
import api from 'services/apiConfig';
import { useLanguage } from 'contexts/LanguageContext';
import { formatDate, todayVn } from 'utils/vnFormat';
import { RESIDENT_STATUSES, birthDateError, filterResidents, residentStatusLabel } from 'utils/residents';

const ROWS_PER_PAGE = 5;
const EMPTY_FORM = { fullName: '', dateOfBirth: '', gender: '', apartmentNumber: '', status: 'THUONGTRU' };
const EMPTY_FILTERS = { status: '', apartment: '', gender: '' };
const columnHelper = createColumnHelper();

// Kiểu nút và ô nhập dùng chung với các trang quản lý khác
const BUTTON = { variant: 'darkBrand', color: 'white', fontSize: 'sm', fontWeight: '500', borderRadius: '10px', px: '15px', py: '5px' };
const FIELD = { variant: 'auth', fontSize: 'sm', mb: '24px', fontWeight: '500', size: 'lg' };

const FieldLabel = ({ children, required }) => {
  const color = useColorModeValue('secondaryGray.900', 'white');
  const star = useColorModeValue('brand.500', 'brand.400');
  return (
    <FormLabel display="flex" ms="4px" fontSize="sm" fontWeight="500" color={color} mb="8px">
      {children}{required && <Text color={star}>*</Text>}
    </FormLabel>
  );
};

/** Quản lý cư dân: hồ sơ người ở, không phải tài khoản đăng nhập. */
export default function ResidentDirectory() {
  const { tr } = useLanguage();
  const toast = useToast();
  const textColor = useColorModeValue('secondaryGray.900', 'white');
  const borderColor = useColorModeValue('gray.200', 'whiteAlpha.100');
  const today = todayVn();

  const [residents, setResidents] = React.useState([]);
  const [apartments, setApartments] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [query, setQuery] = React.useState('');
  const [filters, setFilters] = React.useState(EMPTY_FILTERS);
  const [draftFilters, setDraftFilters] = React.useState(EMPTY_FILTERS);
  const [sorting, setSorting] = React.useState([]);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [selectedIds, setSelectedIds] = React.useState([]);

  const formModal = useDisclosure();
  const filterModal = useDisclosure();
  const deleteModal = useDisclosure();
  const importModal = useDisclosure();
  const [mode, setMode] = React.useState('create');
  const [editingId, setEditingId] = React.useState(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formError, setFormError] = React.useState('');
  const [isSaving, setIsSaving] = React.useState(false);
  const [toDelete, setToDelete] = React.useState([]);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const load = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [res, apts] = await Promise.all([api.get('/admin/residents'), api.get('/apartments/list')]);
      setResidents(Array.isArray(res.data) ? res.data : []);
      setApartments((Array.isArray(apts.data) ? apts.data : []).map((a) => a.apartmentNumber).filter(Boolean).sort());
    } catch (e) {
      toast({ title: tr('Không tải được danh sách cư dân', 'Could not load residents'), status: 'error', isClosable: true });
    } finally {
      setIsLoading(false);
    }
  }, [toast, tr]);

  React.useEffect(() => {
    load();
  }, [load]);

  const filtered = React.useMemo(() => filterResidents(residents, { query, ...filters }), [residents, query, filters]);
  // Cư dân có tài khoản phải xóa ở Quản lý tài khoản nên không chọn được ở đây
  const selectable = filtered.filter((r) => !r.hasAccount);
  const isAllSelected = selectable.length > 0 && selectable.every((r) => selectedIds.includes(r.id));
  const activeFilters = Object.values(filters).filter(Boolean).length;

  // Đổi bộ lọc thì bỏ chọn, để không xóa nhầm người đang bị ẩn khỏi bảng
  React.useEffect(() => {
    setSelectedIds([]);
    setCurrentPage(1);
  }, [query, filters]);

  const openForm = (nextMode, resident) => {
    setMode(nextMode);
    setEditingId(resident?.id ?? null);
    setForm(resident
      ? {
          fullName: resident.fullName || '',
          dateOfBirth: resident.dateOfBirth || '',
          gender: resident.gender || '',
          apartmentNumber: resident.apartmentNumber || '',
          allApartments: (resident.apartmentNumbers || []).join(', '),
          status: resident.status || 'THUONGTRU',
        }
      : EMPTY_FORM);
    setFormError('');
    formModal.onOpen();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const save = async () => {
    const dobError = birthDateError(form.dateOfBirth, today);
    if (!form.fullName.trim()) return setFormError(tr('Vui lòng nhập họ tên', 'Please enter the full name'));
    if (dobError === 'missing') return setFormError(tr('Vui lòng chọn ngày sinh', 'Please choose the date of birth'));
    if (dobError) return setFormError(tr('Ngày sinh không hợp lệ', 'The date of birth is not valid'));
    if (!form.gender) return setFormError(tr('Vui lòng chọn giới tính', 'Please choose the gender'));
    if (!form.apartmentNumber) return setFormError(tr('Vui lòng chọn căn hộ', 'Please choose an apartment'));
    setIsSaving(true);
    const { allApartments, ...payload } = form;
    try {
      if (mode === 'edit') await api.put(`/admin/residents/${editingId}`, payload);
      else await api.post('/admin/residents', payload);
      toast({
        title: mode === 'edit' ? tr('Đã cập nhật cư dân', 'Resident updated') : tr('Đã thêm cư dân', 'Resident added'),
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
      formModal.onClose();
      load();
    } catch (e) {
      setFormError(e.response?.data?.message || tr('Không lưu được', 'Could not save'));
    } finally {
      setIsSaving(false);
    }
    return undefined;
  };

  const askDelete = (list) => {
    if (list.length === 0) {
      toast({
        title: tr('Chưa chọn cư dân', 'No resident selected'),
        description: tr('Vui lòng chọn ít nhất một cư dân để xóa.', 'Please select at least one resident to delete.'),
        status: 'warning',
        duration: 2000,
        isClosable: true,
      });
      return;
    }
    setToDelete(list);
    deleteModal.onOpen();
  };

  const confirmDelete = async () => {
    setIsDeleting(true);
    const errors = [];
    // Lần lượt từng người: nhiều cư dân có thể thuộc cùng một căn hộ
    for (const resident of toDelete) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await api.delete(`/admin/residents/${resident.id}`);
      } catch (e) {
        errors.push(`${resident.fullName}: ${e.response?.data?.message || tr('Không xóa được', 'Could not delete')}`);
      }
    }
    const deleted = toDelete.length - errors.length;
    if (deleted > 0) {
      toast({ title: tr(`Đã xóa ${deleted} cư dân`, `${deleted} resident(s) deleted`), status: 'success', duration: 2000, isClosable: true });
    }
    if (errors.length > 0) {
      toast({
        title: tr(`${errors.length} cư dân không xóa được`, `${errors.length} resident(s) not deleted`),
        description: errors.slice(0, 3).join('; '),
        status: 'error',
        duration: 7000,
        isClosable: true,
      });
    }
    setIsDeleting(false);
    setSelectedIds([]);
    deleteModal.onClose();
    load();
  };

  const handleExport = async () => {
    try {
      const res = await api.get('/admin/export/residents', { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'residents.xlsx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast({ title: tr('Xuất dữ liệu thành công!', 'Export Successful!'), status: 'success', duration: 2000, isClosable: true });
    } catch (e) {
      toast({ title: tr('Xuất dữ liệu thất bại!', 'Export Failed!'), status: 'error', duration: 2000, isClosable: true });
    }
  };

  const header = (label) => () => <Text fontSize={{ sm: '10px', lg: '12px' }} color="gray.400">{label}</Text>;
  const cell = (format) => (info) => (
    <Text color={textColor} fontSize="sm" fontWeight="700">{format ? format(info.getValue()) : info.getValue()}</Text>
  );

  const columns = [
    columnHelper.display({
      id: 'select',
      header: header(tr('Chọn', 'Select')),
      cell: ({ row }) => (
        <Checkbox
          aria-label={tr(`Chọn ${row.original.fullName}`, `Select ${row.original.fullName}`)}
          isChecked={selectedIds.includes(row.original.id)}
          isDisabled={row.original.hasAccount}
          onChange={() => setSelectedIds((prev) => (prev.includes(row.original.id)
            ? prev.filter((id) => id !== row.original.id)
            : [...prev, row.original.id]))}
        />
      ),
    }),
    columnHelper.accessor('id', { header: header('ID'), cell: cell() }),
    columnHelper.accessor('fullName', { header: header(tr('Họ tên', 'Full name')), cell: cell() }),
    columnHelper.accessor((r) => r.dateOfBirth || '', { id: 'dateOfBirth', header: header(tr('Ngày sinh', 'Date of birth')), cell: cell((v) => (v ? formatDate(v) : '—')) }),
    columnHelper.accessor((r) => r.gender || '', { id: 'gender', header: header(tr('Giới tính', 'Gender')), cell: cell((v) => ({ Nam: tr('Nam', 'Male'), Nữ: tr('Nữ', 'Female') }[v] || v || '—')) }),
    columnHelper.accessor((r) => (r.apartmentNumbers?.length ? r.apartmentNumbers.join(', ') : r.apartmentNumber), { id: 'apartment', header: header(tr('Căn hộ', 'Apartment')), cell: cell() }),
    columnHelper.accessor('status', { header: header(tr('Trạng thái cư trú', 'Residence status')), cell: cell((v) => residentStatusLabel(v, tr)) }),
    columnHelper.accessor('hasAccount', { header: header(tr('Tài khoản', 'Account')), cell: cell((v) => (v ? tr('Có', 'Yes') : tr('Chưa có', 'None'))) }),
    columnHelper.display({
      id: 'actions',
      header: header(tr('Thao tác', 'Actions')),
      cell: ({ row }) => {
        const resident = row.original;
        const deleteLabel = resident.hasAccount
          ? tr('Có tài khoản: xóa ở trang Quản lý tài khoản', 'Has an account: delete it on Account Management')
          : tr('Xóa cư dân', 'Delete resident');
        return (
          <Flex>
            <IconButton
              aria-label={tr('Xem cư dân', 'View resident')}
              icon={<Icon as={MdVisibility} w="24px" h="24px" color="black.600" />}
              size="sm"
              variant="ghost"
              onClick={() => openForm('view', resident)}
            />
            <IconButton
              aria-label={tr('Chỉnh sửa cư dân', 'Edit resident')}
              icon={<Icon as={MdEdit} w="24px" h="24px" color="blue.500" />}
              size="sm"
              variant="ghost"
              onClick={() => openForm('edit', resident)}
            />
            <Tooltip label={deleteLabel} shouldWrapChildren isDisabled={!resident.hasAccount}>
              <IconButton
                aria-label={deleteLabel}
                icon={<Icon as={MdDelete} w="24px" h="24px" color="red.500" />}
                size="sm"
                variant="ghost"
                isDisabled={resident.hasAccount}
                onClick={() => askDelete([resident])}
              />
            </Tooltip>
          </Flex>
        );
      },
    }),
  ];

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const { rows } = table.getRowModel();
  const totalPages = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const page = Math.min(currentPage, totalPages); // xóa hết trang cuối thì lùi về trang còn dữ liệu
  const pageRows = rows.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE);
  const startPage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pageNumbers = Array.from({ length: Math.min(5, totalPages) }, (_, i) => startPage + i);
  const readOnly = mode === 'view';

  return (
    <Box pt={{ base: '130px', md: '80px', xl: '80px' }}>
      <Card flexDirection="column" w="100%" px="0px" overflowX="auto" mb="20px">
        <Flex px="25px" mb="8px" justifyContent="space-between" align="center">
          <Text color={textColor} fontSize="22px" fontWeight="700" lineHeight="100%" mr="12px">
            {tr('Danh sách cư dân', 'Resident Table')}
          </Text>
          <Flex align="center">
            <Text color={textColor} fontSize="17px" fontWeight="700" lineHeight="100%" mr="12px">
              {tr('Xuất dữ liệu', 'Export to')}
            </Text>
            <Menu />
          </Flex>
        </Flex>
        <Flex px="25px" mb="8px" gap="8px" justifyContent="space-between" align="center" flexWrap={{ base: 'wrap', lg: 'nowrap' }}>
          <Flex align="center" gap="8px" flexWrap="wrap">
            <Button {...BUTTON} leftIcon={<FiPlus />} onClick={() => openForm('create')}>
              {tr('Thêm cư dân', 'New Resident')}
            </Button>
            <Button
              {...BUTTON}
              leftIcon={<FiFilter />}
              onClick={() => {
                setDraftFilters(filters);
                filterModal.onOpen();
              }}
            >
              {tr('Bộ lọc', 'Filter')}{activeFilters > 0 ? ` (${activeFilters})` : ''}
            </Button>
            <Button
              {...BUTTON}
              leftIcon={isAllSelected ? <FiXSquare /> : <FiCheckSquare />}
              onClick={() => setSelectedIds(isAllSelected ? [] : selectable.map((r) => r.id))}
            >
              {isAllSelected ? tr('Bỏ chọn tất cả', 'Deselect All') : tr('Chọn tất cả', 'Select All')}
            </Button>
            <Button {...BUTTON} leftIcon={<FiTrash2 />} onClick={() => askDelete(residents.filter((r) => selectedIds.includes(r.id)))}>
              {tr('Xóa', 'Delete')}{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
            </Button>
            <Button {...BUTTON} leftIcon={<FiUpload />} onClick={importModal.onOpen}>
              {tr('Nhập Excel', 'Import')}
            </Button>
            <Button {...BUTTON} leftIcon={<FiDownload />} onClick={handleExport}>
              {tr('Xuất Excel', 'Export')}
            </Button>
          </Flex>
          <Box w={{ base: '100%', md: '300px' }}>
            <Input
              placeholder={tr('Tìm kiếm theo họ tên, căn hộ...', 'Search by name, apartment...')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              size="md"
              bg="whiteAlpha.800"
              borderRadius="8px"
              _placeholder={{ color: 'gray.500' }}
            />
          </Box>
        </Flex>

        {isLoading && residents.length === 0 ? (
          <Flex justify="center" align="center" py="20px" minH="200px" flexDirection="column" gap="4">
            <Spinner thickness="4px" speed="0.65s" emptyColor="gray.200" color="blue.500" size="xl" />
            <Text color={textColor} fontSize="md">{tr('Đang tải dữ liệu cư dân...', 'Loading resident data...')}</Text>
          </Flex>
        ) : (
          <>
            <Table variant="simple" color="gray.500" mb="24px" mt="12px">
              <Thead>
                {table.getHeaderGroups().map((group) => (
                  <Tr key={group.id}>
                    {group.headers.map((h) => (
                      <Th key={h.id} pe="10px" borderColor={borderColor} cursor="pointer" onClick={h.column.getToggleSortingHandler()}>
                        <Flex justifyContent="space-between" align="center" fontSize={{ sm: '10px', lg: '12px' }} color="gray.400">
                          {flexRender(h.column.columnDef.header, h.getContext())}
                        </Flex>
                      </Th>
                    ))}
                  </Tr>
                ))}
              </Thead>
              <Tbody>
                {pageRows.length === 0 && (
                  <Tr><Td colSpan={columns.length} textAlign="center" borderColor="transparent">{tr('Không có cư dân phù hợp', 'No matching residents')}</Td></Tr>
                )}
                {pageRows.map((row) => (
                  <Tr key={row.id}>
                    {row.getVisibleCells().map((c) => (
                      <Td key={c.id} fontSize={{ sm: '14px' }} borderColor="transparent">
                        {flexRender(c.column.columnDef.cell, c.getContext())}
                      </Td>
                    ))}
                  </Tr>
                ))}
              </Tbody>
            </Table>
            <Flex justifyContent="center" mt={4} mb={4}>
              <Button size="sm" variant="outline" mr={2} isDisabled={page === 1} onClick={() => setCurrentPage(page - 1)}>
                {tr('Trước', 'Previous')}
              </Button>
              {pageNumbers.map((n) => (
                <Button key={n} size="sm" mx={1} variant={n === page ? 'solid' : 'outline'} onClick={() => setCurrentPage(n)}>{n}</Button>
              ))}
              <Button size="sm" variant="outline" ml={2} isDisabled={page === totalPages} onClick={() => setCurrentPage(page + 1)}>
                {tr('Sau', 'Next')}
              </Button>
            </Flex>
          </>
        )}
      </Card>

      <ImportExcelModal
        isOpen={importModal.isOpen}
        onClose={importModal.onClose}
        title={tr('Nhập cư dân từ Excel', 'Import residents from Excel')}
        endpoint="/admin/residents/import"
        templateUrl="/templates/mau-nhap-cu-dan.xlsx"
        note={tr('Căn hộ trong file phải có sẵn trong hệ thống. Căn hộ nhận cư dân đầu tiên sẽ được lập khoản phí ban đầu, giống như khi thêm bằng tay.',
          'Apartments in the file must already exist. An apartment receiving its first resident gets its initial charges, as when adding by hand.')}
        onImported={load}
      />

      <Modal isOpen={formModal.isOpen} onClose={formModal.onClose} size="5xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            {mode === 'create'
              ? tr('Thêm cư dân', 'New Resident')
              : mode === 'edit' ? tr('Chỉnh sửa cư dân', 'Edit Resident') : tr('Chi tiết cư dân', 'Resident Details')}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Flex direction={{ base: 'column', md: 'row' }} w="100%" gap={{ base: '0px', md: '20px' }}>
              <Box flex="1">
                <FormControl id="resident-name">
                  <FieldLabel required>{tr('Họ và tên', 'Full name')}</FieldLabel>
                  <Input {...FIELD} name="fullName" value={form.fullName} onChange={handleChange} isReadOnly={readOnly} />
                </FormControl>
                <FormControl id="resident-dob">
                  <FieldLabel required>{tr('Ngày sinh', 'Date of birth')}</FieldLabel>
                  <Input {...FIELD} type="date" max={today} name="dateOfBirth" value={form.dateOfBirth} onChange={handleChange} isReadOnly={readOnly} />
                </FormControl>
                <FormControl id="resident-gender">
                  <FieldLabel required>{tr('Giới tính', 'Gender')}</FieldLabel>
                  <Select {...FIELD} name="gender" placeholder={tr('Chọn giới tính', 'Select gender')} value={form.gender} onChange={handleChange} isDisabled={readOnly}>
                    <option value="Nam">{tr('Nam', 'Male')}</option>
                    <option value="Nữ">{tr('Nữ', 'Female')}</option>
                  </Select>
                </FormControl>
              </Box>
              <Box flex="1">
                <FormControl id="resident-apartment">
                  <FieldLabel required>{tr('Căn hộ', 'Apartment')}</FieldLabel>
                  {readOnly ? (
                    <Input {...FIELD} value={form.allApartments} isReadOnly />
                  ) : (
                    <Select {...FIELD} name="apartmentNumber" placeholder={tr('Chọn căn hộ', 'Select apartment')} value={form.apartmentNumber} onChange={handleChange}>
                      {apartments.map((a) => <option key={a} value={a}>{a}</option>)}
                    </Select>
                  )}
                </FormControl>
                <FormControl id="resident-status">
                  <FieldLabel required>{tr('Trạng thái cư trú', 'Residence status')}</FieldLabel>
                  <Select {...FIELD} name="status" value={form.status} onChange={handleChange} isDisabled={readOnly}>
                    {RESIDENT_STATUSES.map((s) => <option key={s} value={s}>{residentStatusLabel(s, tr)}</option>)}
                  </Select>
                </FormControl>
                {formError && (
                  <Text ms="4px" fontSize="sm" fontWeight="bold" color="red.500" display="flex" alignItems="center">
                    <WarningIcon boxSize={4} color="red.500" mr={2} />{formError}
                  </Text>
                )}
              </Box>
            </Flex>
          </ModalBody>
          <ModalFooter>
            {!readOnly && <Button {...BUTTON} onClick={save} isLoading={isSaving}>{tr('Lưu', 'Save')}</Button>}
            <Button {...BUTTON} variant="whiteBrand" color="dark" ml={3} onClick={formModal.onClose}>{tr('Đóng', 'Close')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal isOpen={filterModal.isOpen} onClose={filterModal.onClose} size="xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{tr('Lọc cư dân', 'Filter Residents')}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <FormControl id="filter-status">
              <FieldLabel>{tr('Trạng thái cư trú', 'Residence status')}</FieldLabel>
              <Select {...FIELD} value={draftFilters.status} onChange={(e) => setDraftFilters({ ...draftFilters, status: e.target.value })}>
                <option value="">{tr('Tất cả', 'All')}</option>
                {RESIDENT_STATUSES.map((s) => <option key={s} value={s}>{residentStatusLabel(s, tr)}</option>)}
              </Select>
            </FormControl>
            <FormControl id="filter-apartment">
              <FieldLabel>{tr('Căn hộ', 'Apartment')}</FieldLabel>
              <Select {...FIELD} value={draftFilters.apartment} onChange={(e) => setDraftFilters({ ...draftFilters, apartment: e.target.value })}>
                <option value="">{tr('Tất cả', 'All')}</option>
                {[...new Set(residents.flatMap((r) => r.apartmentNumbers || []))].sort().map((a) => <option key={a} value={a}>{a}</option>)}
              </Select>
            </FormControl>
            <FormControl id="filter-gender">
              <FieldLabel>{tr('Giới tính', 'Gender')}</FieldLabel>
              <Select {...FIELD} value={draftFilters.gender} onChange={(e) => setDraftFilters({ ...draftFilters, gender: e.target.value })}>
                <option value="">{tr('Tất cả', 'All')}</option>
                <option value="Nam">{tr('Nam', 'Male')}</option>
                <option value="Nữ">{tr('Nữ', 'Female')}</option>
              </Select>
            </FormControl>
          </ModalBody>
          <ModalFooter>
            <Button {...BUTTON} variant="whiteBrand" color="dark" mr={3} onClick={() => setDraftFilters(EMPTY_FILTERS)}>{tr('Đặt lại', 'Reset')}</Button>
            <Button
              {...BUTTON}
              onClick={() => {
                setFilters(draftFilters);
                filterModal.onClose();
              }}
            >
              {tr('Lọc', 'Filter')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal isOpen={deleteModal.isOpen} onClose={deleteModal.onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{tr('Xác nhận xóa', 'Confirm Deletion')}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {toDelete.length === 1
              ? tr(`Xóa hồ sơ của ${toDelete[0].fullName} (căn ${toDelete[0].apartmentNumber})? Không hoàn tác được.`,
                `Delete ${toDelete[0].fullName} (apartment ${toDelete[0].apartmentNumber})? This cannot be undone.`)
              : tr(`Xóa hồ sơ của ${toDelete.length} cư dân đã chọn? Không hoàn tác được.`,
                `Delete the ${toDelete.length} selected residents? This cannot be undone.`)}
          </ModalBody>
          <ModalFooter>
            <Button colorScheme="red" fontSize="sm" borderRadius="10px" mr={3} onClick={confirmDelete} isLoading={isDeleting}>{tr('Xóa', 'Delete')}</Button>
            <Button variant="ghost" onClick={deleteModal.onClose}>{tr('Hủy', 'Cancel')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}
