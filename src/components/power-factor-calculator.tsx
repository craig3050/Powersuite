"use client";

import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Zap, Target, Bolt, Waves } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";


type Phase = "single-phase" | "three-phase";

type VoltageOption = {
  label: string;
  value: number;
  phase: Phase;
};

const voltageOptions: VoltageOption[] = [
    { label: "230V Single Phase", value: 230, phase: "single-phase" },
    { label: "400V Three Phase", value: 400, phase: "three-phase" },
    { label: "3.3kV Three Phase", value: 3300, phase: "three-phase" },
    { label: "6.6kV Three Phase", value: 6600, phase: "three-phase" },
    { label: "11kV Three Phase", value: 11000, phase: "three-phase" },
    { label: "33kV Three Phase", value: 33000, phase: "three-phase" },
    { label: "66kV Three Phase", value: 66000, phase: "three-phase" },
    { label: "132kV Three Phase", value: 132000, phase: "three-phase" },
];


export default function PowerFactorCalculator() {
  const [kw, setKw] = useState<number>(1000);
  const [initialPf, setInitialPf] = useState<number>(0.8);
  const [targetPf, setTargetPf] = useState<number>(0.98);
  const [selectedVoltageKey, setSelectedVoltageKey] = useState<string>(String(voltageOptions[1].value));
  
  const selectedVoltageOption = useMemo(() => {
    return voltageOptions.find(option => String(option.value) === selectedVoltageKey) || voltageOptions[1];
  }, [selectedVoltageKey]);


  const maxKw = 15000;

  const handleKwChange = (value: number) => {
    const clampedValue = Math.max(0, Math.min(value, maxKw));
    setKw(clampedValue);
  };
  
  const handleInitialPfChange = (value: number) => {
    const clampedValue = Math.max(0.1, Math.min(value, 1));
    setInitialPf(clampedValue);
  };

  const handleTargetPfChange = (value: number) => {
    const clampedValue = Math.max(0.1, Math.min(value, 1));
    setTargetPf(clampedValue);
  };
  
  const handleVoltageChange = (key: string) => {
    setSelectedVoltageKey(key);
  }

  const {kvarRequired, ampsRequired} = useMemo(() => {
    let kvar = 0;
    if (initialPf < targetPf) {
        const initialAngle = Math.acos(initialPf);
        const targetAngle = Math.acos(targetPf);
        kvar = kw * (Math.tan(initialAngle) - Math.tan(targetAngle));
    }
    kvar = kvar > 0 ? kvar : 0;
    
    const { value: voltage, phase } = selectedVoltageOption;
    const sqrt3 = Math.sqrt(3);
    const phaseMultiplier = phase === 'three-phase' ? sqrt3 : 1;

    const amps = voltage > 0 ? (kvar * 1000) / (voltage * phaseMultiplier) : 0;

    return {kvarRequired: kvar, ampsRequired: amps};
  }, [kw, initialPf, targetPf, selectedVoltageOption]);

  return (
    <Card className="w-full max-w-md shadow-2xl shadow-primary/10 border-border/50">
      <CardContent className="pt-6">
        <div className="space-y-6">
          <div className="space-y-3">
            <Label htmlFor="voltage" className="flex items-center gap-2 text-base">
              <Bolt className="h-5 w-5 text-muted-foreground" />
              Voltage
            </Label>
            <Select onValueChange={handleVoltageChange} value={selectedVoltageKey}>
                <SelectTrigger id="voltage" className="h-12 text-lg font-semibold">
                    <SelectValue placeholder="Select voltage" />
                </SelectTrigger>
                <SelectContent>
                    {voltageOptions.map((option) => (
                        <SelectItem key={option.value} value={String(option.value)}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
          </div>
        
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label htmlFor="kw-input" className="flex items-center gap-2 text-base">
                <Zap className="h-5 w-5 text-muted-foreground" />
                Load
              </Label>
              <div className="relative w-36">
                <Input
                  id="kw-input"
                  type="number"
                  value={kw || ''}
                  onChange={(e) => handleKwChange(Number(e.target.value))}
                  className="h-12 pr-16 text-lg font-bold text-right"
                  min="0"
                  max={maxKw}
                />
                <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-muted-foreground">kW</span>
              </div>
            </div>
            <Slider
              value={[kw]}
              onValueChange={(value) => handleKwChange(value[0])}
              max={maxKw}
              step={10}
            />
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label htmlFor="initial-pf-input" className="flex items-center gap-2 text-base">
                <Target className="h-5 w-5 text-muted-foreground" />
                Initial Power Factor
              </Label>
              <div className="relative w-28">
                <Input
                  id="initial-pf-input"
                  type="number"
                  value={initialPf || ''}
                  onChange={(e) => handleInitialPfChange(Number(e.target.value))}
                  className="h-12 text-lg font-bold text-right"
                  min="0.1"
                  max="1"
                  step="0.01"
                />
              </div>
            </div>
            <Slider
              value={[initialPf]}
              onValueChange={(value) => handleInitialPfChange(value[0])}
              min={0.1}
              max={1}
              step={0.01}
            />
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label htmlFor="target-pf-input" className="flex items-center gap-2 text-base">
                <Target className="h-5 w-5 text-primary" />
                Target Power Factor
              </Label>
              <div className="relative w-28">
                <Input
                  id="target-pf-input"
                  type="number"
                  value={targetPf || ''}
                  onChange={(e) => handleTargetPfChange(Number(e.target.value))}
                  className="h-12 text-lg font-bold text-right"
                  min="0.1"
                  max="1"
                  step="0.01"
                />
              </div>
            </div>
            <Slider
              value={[targetPf]}
              onValueChange={(value) => handleTargetPfChange(value[0])}
              min={0.1}
              max={1}
              step={0.01}
            />
          </div>

          <div className="rounded-lg bg-primary/5 border border-primary/10 p-4 text-center transition-all duration-300 animate-in fade-in-50">
            <Label className="text-base text-muted-foreground">kVAr Required</Label>
            <div className="mt-2 flex items-baseline justify-center gap-2">
              <p className="text-4xl font-bold text-primary font-headline tracking-tight">
                {kvarRequired.toFixed(2)}
              </p>
              <span className="text-xl text-muted-foreground font-headline">kVAr</span>
            </div>
             <div className="mt-2 flex items-baseline justify-center gap-1.5 opacity-80">
                <Waves className="h-4 w-4 text-muted-foreground" />
                <p className="text-lg font-semibold text-secondary-foreground font-headline">
                    {ampsRequired.toFixed(2)}
                </p>
                <span className="text-md text-muted-foreground font-headline">Amps</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
