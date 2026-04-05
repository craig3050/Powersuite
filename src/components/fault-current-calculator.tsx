"use client";

import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bolt, Zap, ShieldAlert, Percent } from "lucide-react";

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

export default function FaultCurrentCalculator() {
  const [selectedVoltageKey, setSelectedVoltageKey] = useState<string>(String(voltageOptions[1].value));
  const [inputValue, setInputValue] = useState<number>(1000); // kVA
  const [impedance, setImpedance] = useState<number>(5); // Percentage

  const selectedVoltageOption = useMemo(() => {
    return voltageOptions.find(option => String(option.value) === selectedVoltageKey) || voltageOptions[1];
  }, [selectedVoltageKey]);
  
  const maxSliderValue = 15000;

  const handleInputValueChange = (value: number) => {
    const clampedValue = Math.max(0, Math.min(value, maxSliderValue));
    setInputValue(clampedValue);
  }

  const { fullLoadAmps, faultCurrent } = useMemo(() => {
    const { value: voltage, phase } = selectedVoltageOption;
    const sqrt3 = Math.sqrt(3);
    const phaseMultiplier = phase === 'three-phase' ? sqrt3 : 1;
    
    const fla = voltage > 0 ? (inputValue * 1000) / (voltage * phaseMultiplier) : 0;
    const fc = impedance > 0 ? fla / (impedance / 100) : 0;

    return {
      fullLoadAmps: fla,
      faultCurrent: fc
    };
  }, [inputValue, selectedVoltageOption, impedance]);

  const handleVoltageChange = (key: string) => {
    setSelectedVoltageKey(key);
  }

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
                        <SelectItem key={option.value} value={String(option.value)} disabled={option.phase === 'single-phase'}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
                <Label htmlFor="input-value" className="flex items-center gap-2 text-base">
                    <Zap className="h-5 w-5 text-muted-foreground" />
                    Input kVA
                </Label>
                <div className="relative w-36">
                    <Input
                        id="input-value"
                        type="number"
                        value={inputValue || ''}
                        onChange={(e) => handleInputValueChange(Number(e.target.value))}
                        className="h-12 pr-16 text-lg font-bold text-right"
                        min="0"
                        max={maxSliderValue}
                    />
                    <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-muted-foreground">kVA</span>
                </div>
            </div>
            <Slider
              value={[inputValue]}
              onValueChange={(value) => handleInputValueChange(value[0])}
              max={maxSliderValue}
              step={100}
            />
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
                <Label htmlFor="impedance" className="flex items-center gap-2 text-base">
                    <Percent className="h-5 w-5 text-muted-foreground" />
                    Impedance
                </Label>
                <div className="relative w-36">
                     <Input
                        id="impedance-value"
                        type="number"
                        value={impedance || ''}
                        onChange={(e) => setImpedance(Number(e.target.value))}
                        className="h-12 pr-10 text-lg font-bold text-right"
                        min="3"
                        max="20"
                        step="0.01"
                    />
                    <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-muted-foreground">%</span>
                </div>
            </div>
            <Slider
              id="impedance"
              value={[impedance]}
              onValueChange={(value) => setImpedance(value[0])}
              min={3}
              max={20}
              step={0.01}
            />
          </div>

          <div className="rounded-lg bg-secondary/50 border border-border/50 p-3 text-center">
            <Label className="text-sm text-muted-foreground">Full Load Current</Label>
            <div className="mt-1 flex items-baseline justify-center gap-2">
                <p className="text-2xl font-bold text-secondary-foreground font-headline tracking-tight">
                {fullLoadAmps.toFixed(2)}
                </p>
                <span className="text-lg text-muted-foreground font-headline">Amps</span>
            </div>
          </div>

          <div className="rounded-lg bg-primary/5 border border-primary/10 p-4 text-center transition-all duration-300 animate-in fade-in-50">
            <Label className="text-base text-muted-foreground">Estimated Fault Current</Label>
            <div className="mt-2 flex items-baseline justify-center gap-2">
                <ShieldAlert className="h-8 w-8 text-primary" />
                <p className="text-4xl font-bold text-primary font-headline tracking-tight">
                {(faultCurrent / 1000).toFixed(2)}
                </p>
                <span className="text-xl text-muted-foreground font-headline">kA</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
