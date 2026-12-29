import express from 'express';
import { recordComplexTransaction } from '../services/ledger.js';
import { toJakartaParts } from '../utils/datetime.js';

export function createVehiclesRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const vehicles = db
      .prepare('SELECT * FROM vehicles WHERE user_id = ? ORDER BY type ASC, id ASC')
      .all(req.user.id);

    const services = db
      .prepare(`
        SELECT vs.*, w.name AS wallet_name, w.provider AS wallet_provider, t.trx_code, t.tx_date, t.tx_time
        FROM vehicle_services vs
        JOIN wallets w ON w.id = vs.wallet_id
        LEFT JOIN transactions t ON t.id = vs.transaction_id
        WHERE vs.user_id = ?
        ORDER BY vs.serviced_at DESC, vs.id DESC
      `)
      .all(req.user.id)
      .map((s) => {
        let items = [];
        try {
          items = JSON.parse(s.items_json || '[]');
        } catch {
          items = [];
        }
        return { ...s, items };
      });

    const motorTotal = services
      .filter((s) => s.vehicle_type === 'motor')
      .reduce((sum, s) => sum + Number(s.total_cost || 0), 0);
    const mobilTotal = services
      .filter((s) => s.vehicle_type === 'mobil')
      .reduce((sum, s) => sum + Number(s.total_cost || 0), 0);

    res.json({
      vehicles,
      services,
      summary: {
        motorTotal,
        mobilTotal,
        totalServicesCount: services.length,
      },
    });
  });

  router.post('/', (req, res) => {
    const {
      type = 'motor',
      name,
      brand = '',
      plateNumber = '',
      year = 2024,
      currentOdometer = 0,
      nextServiceOdometer = 0,
      nextServiceDate = '',
      notes = '',
    } = req.body || {};

    if (!name || !['motor', 'mobil'].includes(type)) {
      return res.status(400).json({ error: 'Jenis (motor/mobil) dan nama kendaraan wajib diisi.' });
    }

    const nowIso = toJakartaParts().iso;
    const info = db
      .prepare(`
        INSERT INTO vehicles (
          user_id, type, name, brand, plate_number, year, current_odometer,
          next_service_odometer, next_service_date, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        req.user.id,
        type,
        String(name).trim(),
        String(brand).trim(),
        String(plateNumber).trim().toUpperCase(),
        Number(year) || 2024,
        Number(currentOdometer) || 0,
        Number(nextServiceOdometer) || 0,
        String(nextServiceDate || ''),
        String(notes || ''),
        nowIso,
        nowIso
      );

    const created = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ vehicle: created });
  });

  router.post('/services', (req, res) => {
    try {
      const {
        vehicleId,
        vehicleType = 'motor',
        walletId,
        serviceType,
        workshopName,
        odometerKm = 0,
        nextServiceKm = 0,
        nextServiceDate = '',
        partsCost = 0,
        laborCost = 0,
        totalCost,
        items = [],
        notes = '',
        txDate,
        txTime,
      } = req.body || {};

      const computedTotal = Number(totalCost || Number(partsCost || 0) + Number(laborCost || 0));
      if (computedTotal <= 0) {
        return res.status(400).json({ error: 'Total biaya servis harus lebih dari 0.' });
      }

      const result = recordComplexTransaction(db, req.user.id, {
        walletId,
        vehicleId,
        txType: vehicleType === 'mobil' ? 'service_mobil' : 'service_motor',
        category: 'Servis Kendaraan',
        subCategory: vehicleType === 'mobil' ? 'Servis Mobil' : 'Servis Motor',
        title: serviceType || (vehicleType === 'mobil' ? 'Servis Mobil' : 'Servis Motor'),
        merchantOrSource: workshopName || 'Bengkel Resmi',
        amount: computedTotal,
        txDate,
        txTime,
        recordedVia: 'manual',
        notes,
        metadata: {
          vehicleType,
          serviceType,
          workshop: workshopName,
          odometerKm: Number(odometerKm || 0),
          nextServiceKm: Number(nextServiceKm || 0),
          nextServiceDate,
          partsCost: Number(partsCost || 0),
          laborCost: Number(laborCost || 0),
          items: Array.isArray(items) ? items : String(items || '').split(',').map((s) => s.trim()).filter(Boolean),
        },
      });

      res.status(201).json(result);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  return router;
}
