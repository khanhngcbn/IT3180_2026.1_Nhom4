import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormErrorMessage,
  FormLabel,
  HStack,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  SimpleGrid,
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
import { AddIcon, DeleteIcon, EditIcon, SearchIcon } from '@chakra-ui/icons';
import api from 'services/apiConfig';
import { useLanguage } from 'contexts/LanguageContext';
import { formatDate, todayVn } from 'utils/vnFormat';
import {
  RESIDENT_STATUSES,
  ageOn,
  filterResidents,
  residentStatusColor,
  residentStatusLabel,
} from 'utils/residents';

const PAGE_SIZE = 15;
const EMPTY_FORM = { fullName: '', dateOfBirth: '', gender: 'Nam', apartmentNumber: '', status: 'THUONGTRU' };

/** Quản lý cư dân: hồ sơ người ở (họ tên, ngày sinh, căn hộ, trạng thái cư trú), không phải tài khoản đăng nhập. */
export default function ResidentDirectory() {
  const { tr } = useLanguage();
  const toast = useToast();
  const cardBg = useColorModeValue('white', 'navy.800');
  const textColor = useColorModeValue('secondaryGray.900', 'white');
  const muted = useColorModeValue('gray.500', 'gray.400');
  const headBg = useColorModeValue('gray.50', 'navy.700');
  const borderColor = useColorModeValue('gray.100', 'whiteAlpha.100');

  const [residents, setResidents] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ query: '', status: '', apartment: '' });
  const [page, setPage] = useState(1);

  const formModal = useDisclosure();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const deleteDialog = useDisclosure();
  const [deleting, setDeleting] = useState(null);
  const cancelRef = React.useRef();

  const today = todayVn();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, apts] = await Promise.all([api.get('/admin/residents'), api.get('/apartments/list')]);
      setResidents(Array.isArray(res.data) ? res.data : []);
      setApartments(
        (Array.isArray(apts.data) ? apts.data : [])
          .map((a) => a.apartmentNumber)
          .filter(Boolean)
          .sort(),
      );
    } catch (e) {
      toast({ title: tr('Không tải được danh sách cư dân', 'Could not load residents'), status: 'error', isClosable: true });
    } finally {
      setLoading(false);
    }
  }, [toast, tr]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => filterResidents(residents, filters), [residents, filters]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const shown = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const counts = useMemo(() => {
    const c = { THUONGTRU: 0, TAMTRU: 0, TAMVANG: 0 };
    residents.forEach((r) => { if (c[r.status] !== undefined) c[r.status] += 1; });
    return c;
  }, [residents]);
  const householdCount = useMemo(
    () => new Set(residents.flatMap((r) => (r.apartmentNumbers?.length ? r.apartmentNumbers : [r.apartmentNumber]))).size,
    [residents],
  );

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, apartmentNumber: filters.apartment || '' });
    setFormError('');
    formModal.onOpen();
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      fullName: r.fullName || '',
      dateOfBirth: r.dateOfBirth || '',
      gender: r.gender || 'Nam',
      apartmentNumber: r.apartmentNumber || '',
      status: r.status || 'THUONGTRU',
    });
    setFormError('');
    formModal.onOpen();
  };

  const save = async () => {
    if (!form.fullName.trim()) return setFormError(tr('Vui lòng nhập họ tên', 'Please enter the full name'));
    if (!form.dateOfBirth) return setFormError(tr('Vui lòng chọn ngày sinh', 'Please choose the date of birth'));
    if (form.dateOfBirth > today) return setFormError(tr('Ngày sinh không được sau ngày hôm nay', 'Date of birth cannot be in the future'));
    if (!form.apartmentNumber) return setFormError(tr('Vui lòng chọn căn hộ', 'Please choose an apartment'));
    setSaving(true);
    try {
      if (editing) await api.put(`/admin/residents/${editing.id}`, form);
      else await api.post('/admin/residents', form);
      toast({
        title: editing ? tr('Đã cập nhật cư dân', 'Resident updated') : tr('Đã thêm cư dân', 'Resident added'),
        status: 'success',
        duration: 2500,
        isClosable: true,
      });
      formModal.onClose();
      load();
    } catch (e) {
      setFormError(e.response?.data?.message || tr('Không lưu được', 'Could not save'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/admin/residents/${deleting.id}`);
      toast({ title: tr('Đã xóa cư dân', 'Resident deleted'), status: 'success', duration: 2500, isClosable: true });
      load();
    } catch (e) {
      toast({
        title: tr('Không xóa được', 'Could not delete'),
        description: e.response?.data?.message,
        status: 'error',
        duration: 6000,
        isClosable: true,
      });
    } finally {
      deleteDialog.onClose();
      setDeleting(null);
    }
  };

  const stat = (label, value, color) => (
    <Box bg={cardBg} borderRadius="16px" p={4} borderLeft="4px solid" borderColor={color}>
      <Text fontSize="sm" color={muted}>{label}</Text>
      <Text fontSize="2xl" fontWeight="700" color={textColor}>{value}</Text>
    </Box>
  );

  return (
    <Box pt={{ base: '130px', md: '80px', xl: '80px' }}>
      <SimpleGrid columns={{ base: 2, md: 5 }} spacing={4} mb={5}>
        {stat(tr('Tổng số cư dân', 'Residents'), residents.length, 'brand.500')}
        {stat(tr('Số hộ (căn hộ có người ở)', 'Households'), householdCount, 'purple.400')}
        {stat(tr('Thường trú', 'Permanent'), counts.THUONGTRU, 'green.400')}
        {stat(tr('Tạm trú', 'Temporary'), counts.TAMTRU, 'blue.400')}
        {stat(tr('Tạm vắng', 'Away'), counts.TAMVANG, 'orange.400')}
      </SimpleGrid>

      <Box bg={cardBg} borderRadius="20px" p={{ base: 4, md: 6 }}>
        <Flex justify="space-between" align={{ base: 'stretch', md: 'center' }} direction={{ base: 'column', md: 'row' }} gap={3} mb={4}>
          <Box>
            <Text fontSize="xl" fontWeight="700" color={textColor}>{tr('Danh sách cư dân', 'Residents')}</Text>
            <Text fontSize="sm" color={muted}>
              {tr('Hồ sơ người đang ở trong chung cư. Tài khoản đăng nhập được quản lý ở trang Quản lý tài khoản.',
                'People living in the building. Login accounts are managed on the Account Management page.')}
            </Text>
          </Box>
          <Button leftIcon={<AddIcon />} variant="brand" onClick={openCreate} flexShrink={0}>
            {tr('Thêm cư dân', 'Add resident')}
          </Button>
        </Flex>

        <Flex gap={3} mb={4} direction={{ base: 'column', md: 'row' }}>
          <InputGroup maxW={{ md: '320px' }}>
            <InputLeftElement pointerEvents="none"><SearchIcon color="gray.400" /></InputLeftElement>
            <Input
              placeholder={tr('Tìm theo họ tên hoặc căn hộ', 'Search by name or apartment')}
              value={filters.query}
              onChange={(e) => setFilter('query', e.target.value)}
            />
          </InputGroup>
          <Select maxW={{ md: '200px' }} value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">{tr('Mọi trạng thái', 'All statuses')}</option>
            {RESIDENT_STATUSES.map((s) => <option key={s} value={s}>{residentStatusLabel(s, tr)}</option>)}
          </Select>
          <Select maxW={{ md: '200px' }} value={filters.apartment} onChange={(e) => setFilter('apartment', e.target.value)}>
            <option value="">{tr('Mọi căn hộ', 'All apartments')}</option>
            {[...new Set(residents.map((r) => r.apartmentNumber))].sort().map((a) => <option key={a} value={a}>{a}</option>)}
          </Select>
        </Flex>

        {loading ? (
          <Flex justify="center" py={10}><Spinner color="brand.500" /></Flex>
        ) : (
          <Box overflowX="auto">
            <Table size="sm">
              <Thead bg={headBg}>
                <Tr>
                  <Th>#</Th>
                  <Th>{tr('Họ tên', 'Full name')}</Th>
                  <Th>{tr('Ngày sinh', 'Date of birth')}</Th>
                  <Th>{tr('Giới tính', 'Gender')}</Th>
                  <Th>{tr('Căn hộ', 'Apartment')}</Th>
                  <Th>{tr('Trạng thái cư trú', 'Residence status')}</Th>
                  <Th>{tr('Tài khoản', 'Account')}</Th>
                  <Th textAlign="right">{tr('Thao tác', 'Actions')}</Th>
                </Tr>
              </Thead>
              <Tbody>
                {shown.length === 0 && (
                  <Tr><Td colSpan={8} textAlign="center" py={8} color={muted}>{tr('Không có cư dân phù hợp', 'No matching residents')}</Td></Tr>
                )}
                {shown.map((r, i) => {
                  const age = r.dateOfBirth ? ageOn(r.dateOfBirth, today) : r.age;
                  return (
                    <Tr key={r.id} borderBottom="1px solid" borderColor={borderColor}>
                      <Td color={muted}>{(page - 1) * PAGE_SIZE + i + 1}</Td>
                      <Td fontWeight="600" color={textColor}>{r.fullName}</Td>
                      <Td color={textColor}>
                        {r.dateOfBirth ? formatDate(r.dateOfBirth) : '—'}
                        {age != null && <Text as="span" color={muted} fontSize="xs"> ({age} {tr('tuổi', 'y/o')})</Text>}
                      </Td>
                      <Td color={textColor}>{r.gender || '—'}</Td>
                      <Td color={textColor}>{r.apartmentNumber}</Td>
                      <Td><Badge colorScheme={residentStatusColor(r.status)} borderRadius="md" px={2}>{residentStatusLabel(r.status, tr)}</Badge></Td>
                      <Td>{r.hasAccount ? <Badge colorScheme="purple" variant="subtle">{tr('Có', 'Yes')}</Badge> : <Text color={muted} fontSize="sm">—</Text>}</Td>
                      <Td textAlign="right">
                        <HStack justify="flex-end" spacing={1}>
                          <Tooltip label={tr('Sửa', 'Edit')}>
                            <IconButton size="sm" variant="ghost" icon={<EditIcon />} aria-label={tr('Sửa', 'Edit')} onClick={() => openEdit(r)} />
                          </Tooltip>
                          <Tooltip label={r.hasAccount ? tr('Cư dân có tài khoản: xóa ở trang Quản lý tài khoản', 'Has an account: delete it on Account Management') : tr('Xóa', 'Delete')}>
                            <IconButton
                              size="sm"
                              variant="ghost"
                              colorScheme="red"
                              icon={<DeleteIcon />}
                              aria-label={tr('Xóa', 'Delete')}
                              isDisabled={r.hasAccount}
                              onClick={() => { setDeleting(r); deleteDialog.onOpen(); }}
                            />
                          </Tooltip>
                        </HStack>
                      </Td>
                    </Tr>
                  );
                })}
              </Tbody>
            </Table>
          </Box>
        )}

        <Flex justify="space-between" align="center" mt={4} fontSize="sm" color={muted}>
          <Text>{tr(`${filtered.length} cư dân`, `${filtered.length} residents`)}</Text>
          <HStack>
            <Button size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} isDisabled={page <= 1}>{tr('Trước', 'Prev')}</Button>
            <Text>{page}/{pageCount}</Text>
            <Button size="sm" onClick={() => setPage((p) => Math.min(pageCount, p + 1))} isDisabled={page >= pageCount}>{tr('Sau', 'Next')}</Button>
          </HStack>
        </Flex>
      </Box>

      <Modal isOpen={formModal.isOpen} onClose={formModal.onClose} isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{editing ? tr('Sửa thông tin cư dân', 'Edit resident') : tr('Thêm cư dân', 'Add resident')}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <FormControl isInvalid={!!formError}>
              <FormLabel>{tr('Họ tên', 'Full name')}</FormLabel>
              <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} mb={3} />
              <SimpleGrid columns={2} spacing={3} mb={3}>
                <Box>
                  <FormLabel>{tr('Ngày sinh', 'Date of birth')}</FormLabel>
                  <Input type="date" max={today} value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
                </Box>
                <Box>
                  <FormLabel>{tr('Giới tính', 'Gender')}</FormLabel>
                  <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="Nam">{tr('Nam', 'Male')}</option>
                    <option value="Nữ">{tr('Nữ', 'Female')}</option>
                  </Select>
                </Box>
              </SimpleGrid>
              <SimpleGrid columns={2} spacing={3}>
                <Box>
                  <FormLabel>{tr('Căn hộ', 'Apartment')}</FormLabel>
                  <Select placeholder={tr('Chọn căn hộ', 'Choose')} value={form.apartmentNumber} onChange={(e) => setForm({ ...form, apartmentNumber: e.target.value })}>
                    {apartments.map((a) => <option key={a} value={a}>{a}</option>)}
                  </Select>
                </Box>
                <Box>
                  <FormLabel>{tr('Trạng thái cư trú', 'Residence status')}</FormLabel>
                  <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {RESIDENT_STATUSES.map((s) => <option key={s} value={s}>{residentStatusLabel(s, tr)}</option>)}
                  </Select>
                </Box>
              </SimpleGrid>
              <FormErrorMessage>{formError}</FormErrorMessage>
            </FormControl>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={formModal.onClose}>{tr('Hủy', 'Cancel')}</Button>
            <Button variant="brand" onClick={save} isLoading={saving}>{tr('Lưu', 'Save')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <AlertDialog isOpen={deleteDialog.isOpen} leastDestructiveRef={cancelRef} onClose={deleteDialog.onClose} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader>{tr('Xóa cư dân', 'Delete resident')}</AlertDialogHeader>
            <AlertDialogBody>
              {tr(`Xóa hồ sơ của ${deleting?.fullName} (căn ${deleting?.apartmentNumber})? Không hoàn tác được.`,
                `Delete ${deleting?.fullName} (apartment ${deleting?.apartmentNumber})? This cannot be undone.`)}
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={deleteDialog.onClose}>{tr('Hủy', 'Cancel')}</Button>
              <Button colorScheme="red" onClick={confirmDelete} ml={3}>{tr('Xóa', 'Delete')}</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}
