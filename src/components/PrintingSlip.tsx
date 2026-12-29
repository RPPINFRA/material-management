import { motion, useReducedMotion } from 'motion/react';
import { ThermalReceiptCard } from './opensource-ui/thermal-receipt-card';

const STEPS = [0, 0.2, 0.36, 0.52, 0.7, 0.85, 1];

export function PrintingSlip() {
  const isStill = Boolean(useReducedMotion());
  return (
    <aside
      aria-hidden="true"
      className="relative hidden overflow-hidden bg-field lg:grid lg:place-items-center"
    >
      <div className="relative w-96">
        <div className="relative z-10 h-7 rounded-full bg-neutral-900 shadow-[0_24px_40px_-14px_rgba(24,24,27,0.55),inset_0_1px_0_rgba(255,255,255,0.25)]">
          <div className="absolute inset-x-6 top-3 h-1.5 rounded-full bg-black shadow-[inset_0_1px_2px_#000]" />
        </div>
        <div className="-mt-3.5 overflow-hidden px-8 pb-12">
          <motion.div
            initial={isStill ? false : { y: '-100%' }}
            animate={{ y: isStill ? 0 : STEPS.map((step) => `${(step - 1) * 100}%`) }}
            transition={{ duration: 3.4, delay: 0.4, times: STEPS, ease: 'easeInOut' }}
          >
            <ThermalReceiptCard
              className="max-w-none"
              title="Material received"
              subtitle="Sample slip"
              meta="MRL/001/26-27"
              items={[
                {
                  key: '1',
                  name: 'TMT Bar 16 mm',
                  detail: '3,200 Kg × ₹61.75',
                  price: '1,97,600.00',
                },
                {
                  key: '2',
                  name: 'Cement OPC 53',
                  detail: '300 Bags × ₹385.00',
                  price: '1,15,500.00',
                },
                {
                  key: '3',
                  name: 'MS Pipe 50 x 3 mm',
                  detail: '60 Nos × ₹1,450.00',
                  price: '87,000.00',
                },
              ]}
              totals={[
                { label: 'Material', value: '4,00,100.00' },
                { label: 'GST', value: '72,018.00' },
                { label: 'TOTAL ₹', value: '4,72,118.00', isStrong: true },
              ]}
              footer="Received, checked and entered"
            />
          </motion.div>
        </div>
      </div>
    </aside>
  );
}
