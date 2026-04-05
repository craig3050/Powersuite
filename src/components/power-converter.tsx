"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bolt, Zap, Waves, Gauge } from "lucide-react";

type ConversionMode = "kw-to-amps" | "amps-to-kw";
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

export default function PowerConverter() {
  const [mode, setMode] = useState<ConversionMode>("kw-to-amps");
  const [selectedVoltageKey, setSelectedVoltageKey] = useState<string>(String(voltageOptions[0].value));
  const [inputValue, setInputValue] = useState<number>(10);
  const [powerFactor, setPowerFactor] = useState<number>(1);

  const selectedVoltageOption = useMemo(() => {
    return voltageOptions.find(option => String(option.value) === selectedVoltageKey) || voltageOptions[0];
  }, [selectedVoltageKey]);
  
  const maxSliderValue = useMemo(() => {
    if (mode === 'kw-to-amps') {
      return 15000;
    } else { // amps-to-kw
      const voltage = selectedVoltageOption.value;
      const maxKw = 15000;
      const sqrt3 = Math.sqrt(3);
      const phase = selectedVoltageOption.phase;
      const phaseMultiplier = phase === 'three-phase' ? sqrt3 : 1;
      // Calculate a reasonable max amps based on max kW for the selected voltage
      const maxAmps = (maxKw * 1000) / (voltage * phaseMultiplier);
      return Math.round(maxAmps / 50) * 50 + 50; // Round to nearest 50
    }
  }, [selectedVoltageOption, mode]);


  const handleInputValueChange = (value: number) => {
    const clampedValue = Math.max(0, Math.min(value, maxSliderValue));
    setInputValue(clampedValue);
  }

  const { outputValue, kvaValue, inputUnit, outputUnit, inputIcon, outputIcon } = useMemo(() => {
    const { value: voltage, phase } = selectedVoltageOption;
    const sqrt3 = Math.sqrt(3);
    const phaseMultiplier = phase === 'three-phase' ? sqrt3 : 1;
    
    if (mode === 'kw-to-amps') {
      const kva = powerFactor > 0 ? inputValue / powerFactor : 0;
      const amps = voltage > 0 ? (kva * 1000) / (voltage * phaseMultiplier) : 0;
      return {
        outputValue: amps,
        kvaValue: kva,
        inputUnit: 'kW',
        outputUnit: 'Amps',
        inputIcon: <Zap className="h-5 w-5 text-muted-foreground" />,
        outputIcon: <Waves className="h-8 w-8 text-primary" />,
      };
    } else { // amps-to-kw
      const kva = voltage > 0 ? (inputValue * voltage * phaseMultiplier) / 1000 : 0;
      const kw = kva * powerFactor;
      return {
        outputValue: kw,
        kvaValue: kva,
        inputUnit: 'Amps',
        outputUnit: 'kW',
        inputIcon: <Waves className="h-5 w-5 text-muted-foreground" />,
        outputIcon: <Zap className="h-8 w-8 text-primary" />,
      };
    }
  }, [mode, inputValue, selectedVoltageOption, powerFactor]);

  const handleTabChange = (value: string) => {
    const newMode = value as ConversionMode;
    setMode(newMode);
    setInputValue(10);
  }
  
  const handleVoltageChange = (key: string) => {
    setSelectedVoltageKey(key);
    setInputValue(10);
  }

  return (
    <Card className="w-full max-w-md shadow-2xl shadow-primary/10 border-border/50">
      <CardContent className="pt-6">
        <Tabs
          value={mode}
          onValueChange={handleTabChange}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 bg-secondary">
            <TabsTrigger value="kw-to-amps" className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">kW → Amps</TabsTrigger>
            <TabsTrigger value="amps-to-kw" className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">Amps → kW</TabsTrigger>
          </TabsList>
        </Tabs>
        
        <div className="mt-6 space-y-6">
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
                <Label htmlFor="input-value" className="flex items-center gap-2 text-base">
                    {inputIcon}
                    Input {inputUnit}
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
                    <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-muted-foreground">{inputUnit}</span>
                </div>
            </div>
            <Slider
              value={[inputValue]}
              onValueChange={(value) => handleInputValueChange(value[0])}
              max={maxSliderValue}
              step={maxSliderValue > 1000 ? 10 : 1}
            />
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
                <Label htmlFor="power-factor" className="flex items-center gap-2 text-base">
                    <Gauge className="h-5 w-5 text-muted-foreground" />
                    Power Factor
                </Label>
                <div className="relative w-36">
                     <Input
                        id="power-factor-value"
                        type="number"
                        value={powerFactor || ''}
                        onChange={(e) => setPowerFactor(Number(e.target.value))}
                        className="h-12 pr-4 text-lg font-bold text-right"
                        min="0"
                        max="1"
                        step="0.01"
                    />
                </div>
            </div>
            <Slider
              id="power-factor"
              value={[powerFactor]}
              onValueChange={(value) => setPowerFactor(value[0])}
              max={1}
              step={0.01}
            />
             <div className="rounded-lg bg-secondary/50 border border-border/50 p-3 text-center">
                <Label className="text-sm text-muted-foreground">Apparent Power</Label>
                <div className="mt-1 flex items-baseline justify-center gap-2">
                    <p className="text-2xl font-bold text-secondary-foreground font-headline tracking-tight">
                    {kvaValue.toFixed(2)}
                    </p>
                    <span className="text-lg text-muted-foreground font-headline">kVA</span>
                </div>
            </div>
          </div>

          <div className="rounded-lg bg-primary/5 border border-primary/10 p-4 text-center transition-all duration-300 animate-in fade-in-50">
            <Label className="text-base text-muted-foreground">Converted Value</Label>
            <div className="mt-2 flex items-baseline justify-center gap-2">
                {outputIcon}
                <p className="text-4xl font-bold text-primary font-headline tracking-tight">
                {outputValue.toFixed(2)}
                </p>
                <span className="text-xl text-muted-foreground font-headline">{outputUnit}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
