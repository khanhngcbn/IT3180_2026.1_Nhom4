package com.example.demo.service;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.demo.entity.ApartmentFeeUnit;
import com.example.demo.repository.ApartmentFeeUnitRepository;

@Service
public class ApartmentFeeUnitService {

    /** Phí quản lý theo đề bài: 7.000đ/m². */
    static final long DEFAULT_MANAGEMENT_FEE_PER_M2 = 7000L;

    @Autowired
    private ApartmentFeeUnitRepository feeUnitRepository;
    
    public ApartmentFeeUnit getFeeUnit() {
        Optional<ApartmentFeeUnit> feeUnitOpt = feeUnitRepository.findById(1L);
        
        if (feeUnitOpt.isPresent()) {
            ApartmentFeeUnit feeUnit = feeUnitOpt.get();
            if (feeUnit.getMotorbikeParkingFeeByMonth() == null
                    || feeUnit.getMotorbikeParkingFeeByHour() == null
                    || feeUnit.getCarParkingFeeByMonth() == null
                    || feeUnit.getCarParkingFeeByHour() == null
                    || feeUnit.getManagementFeePerM2() == null) {
                fillMissingFees(feeUnit);
                feeUnit = feeUnitRepository.save(feeUnit);
            }
            return feeUnit;
        }
        
        // Tạo đơn giá mặc định nếu chưa có
        ApartmentFeeUnit defaultUnit = new ApartmentFeeUnit();
        defaultUnit.setId(1L);
        defaultUnit.setApartmentPricePerM2(300000L);
        defaultUnit.setServiceFeePerM2(15000L);
        defaultUnit.setManagementFeePerM2(DEFAULT_MANAGEMENT_FEE_PER_M2);
        // Phí gửi xe tháng theo đề bài (RAW-030): xe máy 70.000đ, ô tô 1.200.000đ
        defaultUnit.setMotorbikeParkingFeeByMonth(70000L);
        defaultUnit.setMotorbikeParkingFeeByHour(5000L);
        defaultUnit.setCarParkingFeeByMonth(1200000L);
        defaultUnit.setCarParkingFeeByHour(15000L);
        defaultUnit.setWaterFeePerM3(15000L);
        defaultUnit.setElectricityFeePerKWh(3500L);
        feeUnitRepository.save(defaultUnit);
        
        return defaultUnit;
    }
    
    public ApartmentFeeUnit saveFeeUnit(ApartmentFeeUnit feeUnit) {
        if (feeUnit.getManagementFeePerM2() == null) {
            // Nơi gọi chưa biết trường này: giữ đơn giá đang dùng
            feeUnitRepository.findById(1L).ifPresent(saved -> feeUnit.setManagementFeePerM2(saved.getManagementFeePerM2()));
        }
        fillMissingFees(feeUnit);
        return feeUnitRepository.save(feeUnit);
    }

    private static void fillMissingFees(ApartmentFeeUnit feeUnit) {
        if (feeUnit.getManagementFeePerM2() == null) {
            feeUnit.setManagementFeePerM2(DEFAULT_MANAGEMENT_FEE_PER_M2);
        }
        if (feeUnit.getMotorbikeParkingFeeByMonth() == null) {
            feeUnit.setMotorbikeParkingFeeByMonth(0L);
        }
        if (feeUnit.getMotorbikeParkingFeeByHour() == null) {
            feeUnit.setMotorbikeParkingFeeByHour(0L);
        }
        if (feeUnit.getCarParkingFeeByMonth() == null) {
            feeUnit.setCarParkingFeeByMonth(0L);
        }
        if (feeUnit.getCarParkingFeeByHour() == null) {
            feeUnit.setCarParkingFeeByHour(0L);
        }
    }

    public Optional<ApartmentFeeUnit> findById(long l) {
        return feeUnitRepository.findById(l);
    }
}