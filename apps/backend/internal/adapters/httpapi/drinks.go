package httpapi

import (
	"bytes"
	"encoding/json"
	"fmt"

	"github.com/BenSuskins/pubgolf/backend/internal/domain"
)

type drinks []domain.DrinkChoiceSnapshot

func (d drinks) MarshalJSON() ([]byte, error) {
	var buffer bytes.Buffer
	buffer.WriteByte('{')
	for index, value := range d {
		if index > 0 {
			buffer.WriteByte(',')
		}
		key, err := json.Marshal(value.TrackName)
		if err != nil {
			return nil, err
		}
		name, err := json.Marshal(value.Name)
		if err != nil {
			return nil, err
		}
		buffer.Write(key)
		buffer.WriteByte(':')
		buffer.Write(name)
	}
	buffer.WriteByte('}')
	return buffer.Bytes(), nil
}

func (d *drinks) UnmarshalJSON(data []byte) error {
	decoder := json.NewDecoder(bytes.NewReader(data))
	token, err := decoder.Token()
	if err != nil || token != json.Delim('{') {
		return fmt.Errorf("drinks must be an object")
	}
	for decoder.More() {
		key, err := decoder.Token()
		if err != nil {
			return err
		}
		var name string
		if err = decoder.Decode(&name); err != nil {
			return err
		}
		*d = append(*d, domain.DrinkChoiceSnapshot{TrackName: key.(string), Name: name})
	}
	_, err = decoder.Token()
	return err
}
