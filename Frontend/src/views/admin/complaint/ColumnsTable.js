import {
    Flex,
    Box,
    Table,
    Tbody,
    Td,
    Text,
    Th,
    Thead,
    Tr,
    Input,
    useColorModeValue,
    Button,
    Icon,
    useDisclosure,
    Link,
    IconButton,
    Tooltip,
    AlertDialog,
    AlertDialogBody,
    AlertDialogContent,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogOverlay,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    ModalCloseButton,
  } from '@chakra-ui/react';
  import * as React from 'react';
  import { useToast } from '@chakra-ui/react';
  import {
    createColumnHelper,
    flexRender,
    getCoreRowModel,
    getSortedRowModel,
    useReactTable,
  } from '@tanstack/react-table';
  import api from 'services/apiConfig';
  import { MdBlock, MdCheckCircle, MdCancel, MdDelete, MdHourglassEmpty, MdAutorenew } from 'react-icons/md';
  import Card from 'components/card/Card';
  import TableMenu from 'components/menu/TableMenu';
  import { useLanguage } from 'contexts/LanguageContext';
  import { complaintTypeLabel } from 'utils/complaintType';
  import { complaintStatusText, nextComplaintStatus } from 'utils/complaintStatus';
  import { formatDateTime } from 'utils/vnFormat';

  const columnHelper = createColumnHelper();
  const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

  export default function ComplaintTable({ tableData, columnsConfig, refreshData }) {
    const { tr, language } = useLanguage();
    const [sorting, setSorting] = React.useState([]);
    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const borderColor = useColorModeValue('gray.200', 'whiteAlpha.100');
    const toast = useToast();
    const [data, setData] = React.useState([]);
    const [originalData, setOriginalData] = React.useState([]);
    const [currentPage, setCurrentPage] = React.useState(1);
    const [isVisible, setIsVisible] = React.useState(true);
    const contentDisclosure = useDisclosure(); // For content view modal
    const [selectedContent, setSelectedContent] = React.useState('');
    const deleteDisclosure = useDisclosure();
    const [deleting, setDeleting] = React.useState(null);
    const [updatingId, setUpdatingId] = React.useState(null);
    const [isDeleting, setIsDeleting] = React.useState(false);
    const cancelDeleteRef = React.useRef();
    const rowsPerPage = 5;
    const [searchTerm, setSearchTerm] = React.useState('');

    const handleStatusChange = async (complaintId, newStatus) => {
        if (updatingId !== null) return; // tránh bấm liên tiếp làm nhảy hai bước
        setUpdatingId(complaintId);
        try {
          const token = localStorage.getItem('token');
          if (!token) {
            throw new Error('Authentication failed: No token found!');
          }

          const response = await fetch(`${API_BASE_URL}/api/complaints/update-status?id=${complaintId}&status=${newStatus}`, {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${token}`,
            }
          });

          let data = null;
          const contentType = response.headers.get('content-type');

          // Only parse JSON if the body is in JSON format
          if (contentType && contentType.includes('application/json')) {
            data = await response.json();
          }

          if (response.ok) {
            toast({
              title: tr('Cập nhật trạng thái thành công!', 'Status Updated!'),
              description: tr('Trạng thái phản ánh đã được cập nhật thành công.', 'Complaint status has been successfully updated.'),
              status: 'success',
              duration: 2000,
              isClosable: true,
            });
            await refreshData();
          } else {
            throw new Error(data?.message || tr(`Lỗi cập nhật trạng thái (${response.status})`, `Error updating status (${response.status})`));
          }
        } catch (err) {
          console.error('Status Update Error:', err);
          toast({
            title: tr('Cập nhật thất bại!', 'Update Failed!'),
            description: err.message || tr('Lỗi khi cập nhật trạng thái, vui lòng thử lại sau.', 'Error updating status, please try later.'),
            status: 'error',
            duration: 2000,
            isClosable: true,
          });
        } finally {
          setUpdatingId(null);
        }
      };

    const confirmDelete = async () => {
      setIsDeleting(true);
      try {
        await api.delete(`/complaints/delete/${deleting.id}`);
        toast({ title: tr('Đã xóa phản ánh', 'Complaint deleted'), status: 'success', duration: 2500, isClosable: true });
        deleteDisclosure.onClose();
        refreshData();
      } catch (err) {
        toast({
          title: tr('Không xóa được', 'Could not delete'),
          description: typeof err.response?.data === 'string' ? err.response.data : undefined,
          status: 'error',
          duration: 5000,
          isClosable: true,
        });
      } finally {
        setIsDeleting(false);
      }
    };

    React.useEffect(() => {
      if (Array.isArray(tableData)) {
        setOriginalData(tableData);
        setData(tableData);
      } else {
        console.warn('tableData is not an array, skipping update');
      }
    }, [tableData]);

    React.useEffect(() => {
      if (searchTerm.trim() === '') {
        setData(originalData);
      } else {
        setData(
          originalData.filter((item) =>
            Object.values(item).some((value) =>
              String(value).toLowerCase().includes(searchTerm.toLowerCase())
            )
          )
        );
      }
      setCurrentPage(1);
    }, [searchTerm, originalData]);

    const generateColumns = (columnsConfig) => {
      return columnsConfig.map(({ Header, HeaderVi, accessor }) =>
        columnHelper.accessor(accessor, {
          id: accessor,
          header: () => (
            <Text fontSize={{ sm: '10px', lg: '12px' }} color="gray.400">
              {language === 'vi' && HeaderVi ? HeaderVi : Header}
            </Text>
          ),
          cell: (info) => {
            const value = info.getValue();
            if (accessor === 'status') {
              const [icon, iconColor] = {
                PENDING: [MdHourglassEmpty, 'yellow.500'],
                IN_PROGRESS: [MdAutorenew, 'blue.500'],
                RESOLVED: [MdCheckCircle, 'green.500'],
                REJECTED: [MdCancel, 'red.500'],
              }[value] || [MdHourglassEmpty, 'gray.500'];
              const complaintId = info.row.original.id;
              const statusText = complaintStatusText(value, tr);
              const next = nextComplaintStatus(value);
              const hint = tr(
                `Bấm để chuyển sang "${complaintStatusText(next, tr)}"`,
                `Click to change to "${complaintStatusText(next, tr)}"`,
              );
              // Bấm một lần là đổi trạng thái, giống ô trạng thái ở Quản lý tài khoản
              return (
                <Tooltip label={hint} openDelay={400}>
                  <Flex
                    align="center"
                    cursor={updatingId === null ? 'pointer' : 'progress'}
                    opacity={updatingId === complaintId ? 0.5 : 1}
                    onClick={() => handleStatusChange(complaintId, next)}
                  >
                    <IconButton
                      aria-label={`${statusText}. ${hint}`}
                      icon={<Icon as={icon} w="24px" h="24px" color={iconColor} />}
                      size="sm"
                      variant="ghost"
                      mr="8px"
                    />
                    <Text color={textColor} fontSize="sm" fontWeight="700" whiteSpace="nowrap">
                      {statusText}
                    </Text>
                  </Flex>
                </Tooltip>
              );
            } else if (accessor === 'type') {
              return (
                <Text color={textColor} fontSize="sm" fontWeight="700">
                  {complaintTypeLabel(value, tr)}
                </Text>
              );
            } else if (accessor === 'createdAt') {
              return (
                <Text color={textColor} fontSize="sm" fontWeight="700">
                  {formatDateTime(value)}
                </Text>
              );
            } else if (accessor === 'content') {
                if (value.length > 300) {
                  return (
                    <Flex align="center" wrap="wrap">
                      <Text color={textColor} fontSize="sm" fontWeight="700" width="100%">
                        {value.slice(0, 300)}...{'             '}  
                        <Link
                        color="blue.500"
                        fontSize="sm"
                        textDecor="underline"
                        onClick={() => {
                          setSelectedContent(value);
                          contentDisclosure.onOpen();
                        }}
                      >
                        {tr('Xem thêm', 'View more')}
                      </Link>
                      </Text>
                    </Flex>
                  );
                }
              return (
                <Text color={textColor} fontSize="sm" fontWeight="700">
                  {value}
                </Text>
              );
            }
            return (
              <Text color={textColor} fontSize="sm" fontWeight="700">
                {value}
              </Text>
            );
          },
        })
      );
    };

    const columns = [
      ...generateColumns(columnsConfig),
      columnHelper.display({
        id: 'actions',
        header: () => (
          <Text fontSize={{ sm: '10px', lg: '12px' }} color="gray.400">{tr('Thao tác', 'Actions')}</Text>
        ),
        cell: (info) => {
          const complaint = info.row.original;
          const locked = complaint.status === 'IN_PROGRESS';
          const label = locked
            ? tr('Phản ánh đang xử lý, chưa xóa được', 'In progress, cannot be deleted yet')
            : tr('Xóa phản ánh', 'Delete complaint');
          return (
            <Flex>
              {(locked || complaint.status === 'PENDING') && (
                <Tooltip label={tr('Từ chối phản ánh', 'Reject complaint')} shouldWrapChildren>
                  <IconButton
                    size="sm"
                    variant="ghost"
                    icon={<Icon as={MdBlock} w="24px" h="24px" color="orange.400" />}
                    aria-label={tr('Từ chối phản ánh', 'Reject complaint')}
                    isDisabled={updatingId !== null}
                    onClick={() => handleStatusChange(complaint.id, 'REJECTED')}
                  />
                </Tooltip>
              )}
            <Tooltip label={label} shouldWrapChildren>
              <IconButton
                size="sm"
                variant="ghost"
                icon={<Icon as={MdDelete} w="24px" h="24px" color="red.500" />}
                aria-label={label}
                isDisabled={locked}
                onClick={() => {
                  setDeleting(complaint);
                  deleteDisclosure.onOpen();
                }}
              />
            </Tooltip>
            </Flex>
          );
        },
      }),
    ];

    const table = useReactTable({
      data,
      columns,
      state: { sorting },
      onSortingChange: setSorting,
      getCoreRowModel: getCoreRowModel(),
      getSortedRowModel: getSortedRowModel(),
    });

    const totalPages = Math.ceil(table.getRowModel().rows.length / rowsPerPage);
    const paginatedRows = table
      .getRowModel()
      .rows.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

    return (
      <Card
        flexDirection="column"
        w="100%"
        px="0px"
        overflowX="auto"
      >
        <Flex px="25px" mb="8px" justifyContent="space-between" align="center">
          <Flex align="center">
            <Text
              color={textColor}
              fontSize="22px"
              fontWeight="700"
              lineHeight="100%"
              mr="12px"
            >
              {tr('Tất cả phản ánh', 'All Complaints')}
            </Text>
          </Flex>
          <Flex align="center">
            <Text
              color={textColor}
              fontSize="17px"
              fontWeight="700"
              lineHeight="100%"
              mr="12px"
            >
              {tr('Xuất dữ liệu', 'Export to')}
            </Text>
            <TableMenu />
          </Flex>
        </Flex>
        {isVisible && (
          <>
            <Box px="25px" mb="12px">
              <Input
                placeholder={tr('Tìm kiếm theo tiêu đề...', 'Search by title...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                size="md"
                bg="whiteAlpha.800"
                _placeholder={{ color: 'gray.500' }}
              />
            </Box>
            <Table variant="simple" color="gray.500" mb="24px" mt="12px">
              <Thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <Tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <Th
                        key={header.id}
                        pe="10px"
                        borderColor={borderColor}
                        cursor="pointer"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        <Flex
                          justifyContent="space-between"
                          align="center"
                          fontSize={{ sm: '10px', lg: '12px' }}
                          color="gray.400"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                        </Flex>
                      </Th>
                    ))}
                  </Tr>
                ))}
              </Thead>
              <Tbody>
                {paginatedRows.map((row) => (
                  <Tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <Td
                        key={cell.id}
                        fontSize={{ sm: '14px' }}
                        minW={{ sm: '150px', md: '200px', lg: 'auto' }}
                        borderColor="transparent"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </Td>
                    ))}
                  </Tr>
                ))}
              </Tbody>
            </Table>
            <Flex justifyContent="center" mt={4} mb={4}>
              <Button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                isDisabled={currentPage === 1}
                mr={2}
              >
                {tr('Trước', 'Previous')}
              </Button>
              {[...Array(totalPages)].map((_, index) => (
                <Button
                  key={index + 1}
                  onClick={() => setCurrentPage(index + 1)}
                  variant={currentPage === index + 1 ? 'solid' : 'outline'}
                  mx={1}
                >
                  {index + 1}
                </Button>
              ))}
              <Button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                isDisabled={currentPage === totalPages}
                ml={2}
              >
                {tr('Sau', 'Next')}
              </Button>
            </Flex>
          </>
        )}
        <AlertDialog
          isOpen={deleteDisclosure.isOpen}
          leastDestructiveRef={cancelDeleteRef}
          onClose={deleteDisclosure.onClose}
          isCentered
        >
          <AlertDialogOverlay>
            <AlertDialogContent>
              <AlertDialogHeader>{tr('Xóa phản ánh', 'Delete complaint')}</AlertDialogHeader>
              <AlertDialogBody>
                {tr(`Xóa phản ánh số ${deleting?.id} "${deleting?.title}"? Không hoàn tác được.`,
                  `Delete complaint #${deleting?.id} "${deleting?.title}"? This cannot be undone.`)}
              </AlertDialogBody>
              <AlertDialogFooter>
                <Button ref={cancelDeleteRef} onClick={deleteDisclosure.onClose}>{tr('Hủy', 'Cancel')}</Button>
                <Button colorScheme="red" ml={3} onClick={confirmDelete} isLoading={isDeleting}>{tr('Xóa', 'Delete')}</Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialogOverlay>
        </AlertDialog>
        <Modal isOpen={contentDisclosure.isOpen} onClose={contentDisclosure.onClose} size="2xl">
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>{tr('Nội dung đầy đủ phản ánh', 'Full Complaint Content')}</ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <Text>{selectedContent}</Text>
            </ModalBody>
            <ModalFooter>
              <Button
                variant="darkBrand"
                color="white"
                fontSize="sm"
                fontWeight="500"
                borderRadius="10px"
                px="15px"
                py="5px"
                onClick={contentDisclosure.onClose}
              >
                {tr('Đóng', 'Close')}
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </Card>
    );
  }
